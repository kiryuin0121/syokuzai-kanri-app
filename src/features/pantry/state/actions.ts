import type { QueryClient } from "@tanstack/react-query";
import { CATALOG_BY_ID } from "../catalog";
import { applyOp } from "../model";
import {
  type Item,
  type ItemState,
  OP_LIMIT,
  type Snapshot,
  STATE_LABEL,
} from "../schema";
import type { Outbox } from "./outbox";
import { PANTRY_KEY } from "./pantry-query";
import type { PantryStore } from "./store";
import type { Draft, Ui } from "./ui";

const uuid = () => crypto.randomUUID();
/** 同じ時刻の記録は id の順に並ぶので、並べ替えておいて品の順と合わせる */
const uuids = (list: unknown[]) => list.map(uuid).sort();
const nowIso = () => new Date().toISOString();

/** サーバーが1度に受け取れる数ごとに分ける */
const chunks = <T>(list: T[]) =>
  Array.from({ length: Math.ceil(list.length / OP_LIMIT) }, (_, n) =>
    list.slice(n * OP_LIMIT, (n + 1) * OP_LIMIT),
  );

/** 画面の操作を、在庫の変更・通知・元に戻すにつなぐ */
export function createActions(
  store: PantryStore,
  outbox: Outbox,
  ui: Ui,
  client: QueryClient,
) {
  const current = () => {
    const base = client.getQueryData<Snapshot>(PANTRY_KEY);
    return store
      .getState()
      .ops.reduce(applyOp, base ?? { items: [], changes: [] });
  };

  function update(
    targets: Item[],
    to: { state: ItemState; due?: string | null },
    bought = false,
  ) {
    const updates = targets
      .map((i) => ({
        id: i.id,
        state: to.state,
        due: to.due === undefined ? i.due : to.due,
      }))
      .filter(
        (u, n) => u.state !== targets[n].state || u.due !== targets[n].due,
      );
    const changeIds = uuids(updates);
    const ids = chunks(changeIds);
    const at = nowIso();
    for (const [n, part] of chunks(updates).entries()) {
      outbox.push({
        opId: uuid(),
        type: "update",
        updates: part,
        bought,
        changeIds: ids[n],
        at,
      });
    }
    return changeIds;
  }

  function undo(changeIds: string[]) {
    ui.unmarkBought(changeIds);
    for (const part of chunks(changeIds)) {
      outbox.push({ opId: uuid(), type: "undo", changeIds: part });
    }
  }

  function add(picks: string[], drafts: Draft[]) {
    const taken = new Set(current().items.map((i) => i.candidateId));
    const items = picks.flatMap((key) => {
      const draft = drafts.find((d) => d.id === key);
      if (draft) {
        const { createdAt: _, ...item } = draft;
        return item;
      }
      const c = CATALOG_BY_ID.get(key);
      if (!c || taken.has(key)) return [];
      const { id, reading: _, ...rest } = c;
      return {
        ...rest,
        id: uuid(),
        candidateId: id,
        state: "aru" as const,
        due: null,
      };
    });
    const ids = chunks(uuids(items));
    const at = nowIso();
    for (const [n, part] of chunks(items).entries()) {
      outbox.push({
        opId: uuid(),
        type: "add",
        items: part,
        changeIds: ids[n],
        at,
      });
    }
  }

  return {
    /** 状態の選択の「決定」。何も変えていなければ、何もしない */
    saveItem(item: Item, state: ItemState, due: string | null) {
      const ids = update([item], { state, due });
      if (ids.length) {
        ui.showToast(`${item.name}を「${STATE_LABEL[state]}」にしました`, ids);
      }
    },
    /** 複数選択の「決定」 */
    saveMany(items: Item[], state: ItemState) {
      const ids = update(items, { state });
      ui.clearMulti();
      if (ids.length) {
        ui.showToast(
          `${items.length}品を「${STATE_LABEL[state]}」にしました`,
          ids,
        );
      }
    },
    /** 買うものの品を押す。「買った」の品なら元に戻す。続けて押すので、通知は出さない */
    toggleBought(item: Item) {
      ui.hideToast();
      const changeId = store.getState().bought[item.id];
      if (changeId) {
        undo([changeId]);
        return;
      }
      const [id] = update([item], { state: "aru" }, true);
      if (id) ui.markBought(item.id, id);
    },
    /** 一覧から外す。複数選択の品は、まとめて外す */
    removeItems(items: Item[]) {
      const changeIds = uuids(items);
      ui.clearMulti();
      const ids = chunks(changeIds);
      const at = nowIso();
      for (const [n, part] of chunks(items).entries()) {
        outbox.push({
          opId: uuid(),
          type: "remove",
          ids: part.map((i) => i.id),
          changeIds: ids[n],
          at,
        });
      }
      const what = items.length === 1 ? items[0].name : `${items.length}品`;
      ui.showToast(`${what}を一覧から外しました`, changeIds);
    },
    /** 候補の画面で選んだ食材を、delay ミリ秒後に一覧へ加える。選んだ食材は、呼んだ時に決まる */
    addPicked(delay: number) {
      const { picks, drafts } = store.getState();
      setTimeout(() => add(picks, drafts), delay);
    },
    undoToast() {
      const { toast } = store.getState();
      if (!toast) return;
      ui.hideToast();
      undo(toast.changeIds);
    },
  };
}
