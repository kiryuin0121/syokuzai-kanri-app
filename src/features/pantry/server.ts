import "server-only";
import type { z } from "zod";
import {
  type Change as ChangeRow,
  type Item as ItemRow,
  Prisma,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { compareItems, withCatalog } from "./catalog";
import { groupUpdates, itemsBefore, RECENT_LIMIT } from "./model";
import {
  type addSchema,
  type Change,
  type Item,
  itemSchema,
  type removeSchema,
  type Snapshot,
  type undoSchema,
  type updateSchema,
} from "./schema";

type Tx = Prisma.TransactionClient;

const toItem = (r: ItemRow): Item =>
  withCatalog({
    id: r.id,
    candidateId: r.candidateId,
    name: r.name,
    icon: r.icon,
    category: r.category,
    subcategory: r.subcategory,
    state: r.state,
    due: r.due?.toISOString().slice(0, 10) ?? null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  });

const toPastItem = (json: unknown) => {
  const item = itemSchema.nullable().parse(json);
  return item && withCatalog(item);
};

const toChange = (r: ChangeRow): Change => ({
  id: r.id,
  itemId: r.itemId,
  before: toPastItem(r.before),
  after: toPastItem(r.after),
  bought: r.bought,
  createdAt: r.createdAt.toISOString(),
});

const toRow = (userId: string, i: Item) => ({
  ...i,
  userId,
  due: i.due ? new Date(i.due) : null,
});

async function read(tx: Tx, userId: string): Promise<Snapshot> {
  const items = await tx.item.findMany({
    where: { OR: [{ userId }, { NOT: { userId } }] },
  });
  const changes = await tx.change.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: RECENT_LIMIT,
  });
  return {
    items: items.map(toItem).sort(compareItems),
    changes: changes.map(toChange),
  };
}

async function record(tx: Tx, userId: string, changes: Change[]) {
  await tx.change.createMany({
    data: changes.map((c) => ({
      ...c,
      userId,
      before: c.before ?? Prisma.DbNull,
      after: c.after ?? Prisma.DbNull,
    })),
    skipDuplicates: true,
  });
}

/**
 * 変更を1つの取引で行い、新しい在庫を返す。
 * 通信が切れて同じ操作が2度届いても、記録の id で見分けて2度は当てない。
 */
function change(
  userId: string,
  changeIds: string[],
  run: (tx: Tx) => Promise<void>,
) {
  return prisma.$transaction(
    async (tx) => {
      const done = await tx.change.count({
        where: { userId, id: { in: changeIds } },
      });
      if (!done) await run(tx);
      return read(tx, userId);
    },
    { timeout: 15_000 },
  );
}

export const getSnapshot = (userId: string) => read(prisma, userId);

export const addItems = (userId: string, input: z.infer<typeof addSchema>) =>
  change(userId, input.changeIds, async (tx) => {
    const items = input.items.map((i) => ({
      ...i,
      createdAt: input.at,
      updatedAt: input.at,
    }));
    const rows = await tx.item.createManyAndReturn({
      data: items.map((i) => toRow(userId, i)),
      select: { id: true },
      // ほかの端末が同じ候補を先に加えていた時は、そのままにする
      skipDuplicates: true,
    });
    const added = new Set(rows.map((r) => r.id));
    await record(
      tx,
      userId,
      items.flatMap((item, n) =>
        added.has(item.id)
          ? {
              id: input.changeIds[n],
              itemId: item.id,
              before: null,
              after: item,
              bought: false,
              createdAt: input.at,
            }
          : [],
      ),
    );
  });

export const updateItems = (
  userId: string,
  input: z.infer<typeof updateSchema>,
) =>
  change(userId, input.changeIds, async (tx) => {
    const rows = await tx.item.findMany({
      where: { userId, id: { in: input.updates.map((u) => u.id) } },
    });
    const current = new Map(rows.map((r) => [r.id, toItem(r)]));
    const changes: Change[] = [];
    for (const [n, u] of input.updates.entries()) {
      const before = current.get(u.id);
      if (!before) continue;
      const after = { ...before, ...u, updatedAt: input.at };
      changes.push({
        id: input.changeIds[n],
        itemId: u.id,
        before,
        after,
        bought: input.bought,
        createdAt: input.at,
      });
    }
    for (const { ids, state, due } of groupUpdates(input.updates)) {
      await tx.item.updateMany({
        where: { userId, id: { in: ids } },
        data: {
          state,
          due: due ? new Date(due) : null,
          updatedAt: input.at,
        },
      });
    }
    await record(tx, userId, changes);
  });

export const removeItems = (
  userId: string,
  input: z.infer<typeof removeSchema>,
) =>
  change(userId, input.changeIds, async (tx) => {
    const where = { userId, id: { in: input.ids } };
    const rows = await tx.item.findMany({ where });
    const current = new Map(rows.map((r) => [r.id, toItem(r)]));
    await tx.item.deleteMany({ where });
    await record(
      tx,
      userId,
      input.ids.flatMap((id, n) => {
        const before = current.get(id);
        return before
          ? {
              id: input.changeIds[n],
              itemId: id,
              before,
              after: null,
              bought: false,
              createdAt: input.at,
            }
          : [];
      }),
    );
  });

/** 記録にある「変える前の品」へ戻し、記録を消す */
export const undoChanges = (
  userId: string,
  input: z.infer<typeof undoSchema>,
) =>
  prisma.$transaction(
    async (tx) => {
      const where = { userId, id: { in: input.changeIds } };
      const rows = await tx.change.findMany({
        where,
        orderBy: { createdAt: "asc" },
      });
      const before = itemsBefore(rows.map(toChange));
      await tx.item.deleteMany({
        where: { userId, id: { in: [...before.keys()] } },
      });
      await tx.item.createMany({
        data: [...before.values()].flatMap((i) => (i ? toRow(userId, i) : [])),
        skipDuplicates: true,
      });
      await tx.change.deleteMany({ where });
      return read(tx, userId);
    },
    { timeout: 15_000 },
  );
