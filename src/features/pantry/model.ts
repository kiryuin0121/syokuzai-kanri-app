import { CATALOG, CATEGORIES, compareItems } from "./catalog";
import { isDueSoon } from "./date";
import type { Change, Item, Op, Snapshot } from "./schema";

export const RECENT_LIMIT = 30;

/** 操作を在庫に当てる。サーバーの処理（server.ts）と同じ結果になる */
export function applyOp(snapshot: Snapshot, op: Op): Snapshot {
  const items = new Map(snapshot.items.map((i) => [i.id, i]));
  let changes = snapshot.changes;
  const added: Change[] = [];
  const record = (
    n: number,
    itemId: string,
    before: Item | null,
    after: Item | null,
    at: string,
    ids: string[],
    bought = false,
  ) => added.push({ id: ids[n], itemId, before, after, bought, createdAt: at });

  switch (op.type) {
    case "add": {
      const taken = new Set(snapshot.items.map((i) => i.candidateId));
      op.items.forEach((n, i) => {
        if (items.has(n.id)) return;
        if (n.candidateId !== null && taken.has(n.candidateId)) return;
        const item = { ...n, createdAt: op.at, updatedAt: op.at };
        items.set(n.id, item);
        record(i, n.id, null, item, op.at, op.changeIds);
      });
      break;
    }
    case "update":
      op.updates.forEach((u, i) => {
        const before = items.get(u.id);
        if (!before) return;
        const after = { ...before, ...u, updatedAt: op.at };
        items.set(u.id, after);
        record(i, u.id, before, after, op.at, op.changeIds, op.bought);
      });
      break;
    case "remove":
      op.ids.forEach((id, i) => {
        const before = items.get(id);
        if (!before) return;
        items.delete(id);
        record(i, id, before, null, op.at, op.changeIds);
      });
      break;
    case "undo": {
      const ids = new Set(op.changeIds);
      for (const c of changes) {
        if (!ids.has(c.id)) continue;
        if (c.before) items.set(c.itemId, c.before);
        else items.delete(c.itemId);
      }
      changes = changes.filter((c) => !ids.has(c.id));
    }
  }
  const known = new Set(changes.map((c) => c.id));
  return {
    items: [...items.values()].sort(compareItems),
    changes: [...added.filter((c) => !known.has(c.id)), ...changes].sort(
      (a, b) =>
        b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
    ),
  };
}

/**
 * 同じ内容に変える品を1組にまとめ、1度の問い合わせで書き込めるようにする。
 * 同じ品が2度あれば、後の内容にする
 */
export function groupUpdates(updates: Pick<Item, "id" | "state" | "due">[]) {
  const groups = new Map<
    string,
    { state: Item["state"]; due: Item["due"]; ids: string[] }
  >();
  const last = new Map(updates.map((u) => [u.id, u]));
  for (const { id, state, due } of last.values()) {
    const key = `${state}:${due}`;
    const group = groups.get(key);
    if (group) group.ids.push(id);
    else groups.set(key, { state, due, ids: [id] });
  }
  return [...groups.values()];
}

/** 品ごとに、最初の変更の前の姿へ戻す。変更は古い順に渡す。null は、まだ加えていなかった品 */
export function itemsBefore(changes: Pick<Change, "itemId" | "before">[]) {
  const before = new Map<string, Item | null>();
  for (const c of changes) {
    if (!before.has(c.itemId)) before.set(c.itemId, c.before);
  }
  return before;
}

export const isToBuy = (i: Pick<Item, "state">) => i.state !== "aru";
export const countToBuy = (items: Pick<Item, "state">[]) =>
  items.filter(isToBuy).length;

export type Section<T> = {
  category: string;
  groups: { subcategory: string | null; items: T[] }[];
};

/** 並べ替えた品を、大分類と中分類にまとめる */
export function toSections<
  T extends { category: string; subcategory: string | null },
>(items: T[]): Section<T>[] {
  const sections: Section<T>[] = [];
  for (const item of items) {
    let s = sections.at(-1);
    if (s?.category !== item.category) {
      s = { category: item.category, groups: [] };
      sections.push(s);
    }
    let g = s.groups.at(-1);
    if (!g || g.subcategory !== item.subcategory) {
      g = { subcategory: item.subcategory, items: [] };
      s.groups.push(g);
    }
    g.items.push(item);
  }
  return sections;
}

export function countByCategory(items: { category: string }[]) {
  const counts = new Map<string, number>();
  for (const i of items)
    counts.set(i.category, (counts.get(i.category) ?? 0) + 1);
  return counts;
}

export const sortCategories = (names: Iterable<string>) => {
  const set = new Set(names);
  return CATEGORIES.filter((c) => set.has(c));
};

/** ひらがなとカタカナ、大文字と小文字を区別しない */
export const normalize = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

const READING = new Map(CATALOG.map((c) => [c.id, c.reading]));

/** 名前で探す。2文字以上なら、漢字の名前も読みで見つかる */
export function matches(
  item: { name: string; candidateId: string | null },
  query: string,
) {
  const q = normalize(query.trim());
  if (!q) return true;
  if (normalize(item.name).includes(q)) return true;
  return (
    q.length >= 2 && (READING.get(item.candidateId ?? "") ?? "").includes(q)
  );
}

/** 登録の名前に似た候補を1つ返す */
export function similarCandidate(name: string, taken: Set<string | null>) {
  const q = normalize(name.trim());
  if (q.length < 2) return null;
  const free = CATALOG.filter((c) => !taken.has(c.id));
  const hit = (test: (s: string) => boolean) =>
    free.find((c) => test(normalize(c.name)) || test(c.reading));
  return hit((s) => s === q) ?? hit((s) => s.startsWith(q)) ?? null;
}

export const isSoon = (today: string) => (i: Pick<Item, "due">) =>
  isDueSoon(i.due, today);
