import type { QueryClient } from "@tanstack/react-query";
import { CATALOG_BY_ID } from "../catalog";
import { applyOp } from "../model";
import {
  type Item,
  type ItemState,
  type Snapshot,
  STATE_LABEL,
} from "../schema";
import { type Outbox, PANTRY_KEY } from "./outbox";
import type { Draft, Ui } from "./ui";

const uuid = () => crypto.randomUUID();
/** 同じ時刻の記録は id の順に並ぶので、並べ替えておいて品の順と合わせる */
const uuids = (list: unknown[]) => list.map(uuid).sort();
const nowIso = () => new Date().toISOString();

/** 画面の操作を、在庫の変更・通知・元に戻すにつなぐ */
export function createActions(outbox: Outbox, ui: Ui, client: QueryClient) {
  const current = () => {
    const base = client.getQueryData<Snapshot>(PANTRY_KEY);
    return outbox.store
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
    if (updates.length) {
      outbox.push({
        opId: uuid(),
        type: "update",
        updates,
        bought,
        changeIds,
        at: nowIso(),
      });
    }
    return changeIds;
  }

  function undo(changeIds: string[]) {
    ui.unmarkBought(changeIds);
    outbox.push({ opId: uuid(), type: "undo", changeIds });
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
    if (!items.length) return;
    outbox.push({
      opId: uuid(),
      type: "add",
      items,
      changeIds: uuids(items),
      at: nowIso(),
    });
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
    /** 買うものの品を押す。「買った」の品なら元に戻す */
    toggleBought(item: Item) {
      const changeId = ui.store.getState().bought[item.id];
      if (changeId) {
        ui.hideToast();
        undo([changeId]);
        return;
      }
      const [id] = update([item], { state: "aru" }, true);
      if (!id) return;
      ui.markBought(item.id, id);
      ui.showToast(`${item.name}を「買った」にしました`, [id]);
    },
    /** 一覧から外す。複数選択の品は、まとめて外す */
    removeItems(items: Item[]) {
      const changeIds = uuids(items);
      ui.clearMulti();
      outbox.push({
        opId: uuid(),
        type: "remove",
        ids: items.map((i) => i.id),
        changeIds,
        at: nowIso(),
      });
      const what = items.length === 1 ? items[0].name : `${items.length}品`;
      ui.showToast(`${what}を一覧から外しました`, changeIds);
    },
    /** 候補の画面で選んだ食材を、delay ミリ秒後に一覧へ加える。選んだ食材は、呼んだ時に決まる */
    addPicked(delay: number) {
      const { picks, drafts } = ui.store.getState();
      setTimeout(() => add(picks, drafts), delay);
    },
    undoToast() {
      const { toast } = ui.store.getState();
      if (!toast) return;
      ui.hideToast();
      undo(toast.changeIds);
    },
  };
}
