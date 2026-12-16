import { createStore } from "zustand/vanilla";
import type { Item } from "../schema";

export type View = "all" | "buy" | "due";

/** 一覧の上に重なる画面。SP では全画面か下から出る面、PC では右の欄かダイアログになる */
export type Layer =
  | { name: "item"; id: string }
  /** 複数選択の品の状態を変える面（SP） */
  | { name: "multi" }
  | { name: "search" }
  /** place は、はじめに見せる分類（placeKey の値）。id は、開くたびに変わる */
  | { name: "add"; query: string; place?: string; id?: string }
  /** place は、はじめに選んでおく分類（placeKey の値） */
  | { name: "register"; place?: string }
  | { name: "settings" }
  | { name: "qr" }
  | { name: "delete" };

export type LayerName = Layer["name"];

/** 候補にない食材として登録した、一覧に加える前の品 */
export type Draft = Omit<Item, "updatedAt">;

export type Toast = { id: string; text: string; changeIds: string[] };

export type UiState = {
  view: View;
  /** 買うものの表示で「買った」にした品と、その記録の id */
  bought: Record<string, string>;
  /** 在庫の検索の語 */
  query: string;
  /** 一覧の複数選択 */
  multi: string[];
  layers: Layer[];
  /** 候補の画面で選んだ食材（候補の id か、登録した品の id） */
  picks: string[];
  drafts: Draft[];
  toast: Toast | null;
};

const TOAST_MS = 5000;

type HistoryState = { pantryLayers?: Layer[] } | null;

export function createUi() {
  const store = createStore<UiState>(() => ({
    view: "all",
    bought: {},
    query: "",
    multi: [],
    layers: [],
    picks: [],
    drafts: [],
    toast: null,
  }));
  const { getState: get, setState: set } = store;
  /**
   * 配置が変わっても引き継ぐ、入力の途中の値。名前は、画面の名前か `${画面}:scroll`。
   * 画面を新しく開く時に消す。
   */
  const kept = new Map<string, unknown>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** 検索の画面を閉じたら、語も消す */
  const closed = (next: Layer[]) => {
    const has = (l: Layer[]) => l.some(({ name }) => name === "search");
    return has(get().layers) && !has(next)
      ? { layers: next, query: "" }
      : { layers: next };
  };

  const write = (layers: Layer[], method: "pushState" | "replaceState") => {
    set({ layers });
    window.history[method](
      { ...window.history.state, pantryLayers: layers },
      "",
    );
  };

  /** 入力の途中の値を消す。候補の画面は、前に選んだ食材を消し、閉じていく途中の画面も使い回さずに開く */
  const prepare = (layer: Layer): Layer => {
    kept.delete(layer.name);
    if (layer.name === "search") set({ query: "" });
    if (layer.name !== "add") return layer;
    kept.delete("add:scroll");
    set({ picks: [], drafts: [] });
    return { ...layer, id: crypto.randomUUID() };
  };

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((v) => v !== id) : [...list, id];

  return {
    store,
    kept,

    /** ブラウザの「戻る」で、重なった画面を1つずつ閉じられるようにする */
    connectHistory() {
      if ((window.history.state as HistoryState)?.pantryLayers?.length) {
        write([], "replaceState");
      }
      const onPop = (e: PopStateEvent) => {
        const next = (e.state as HistoryState)?.pantryLayers ?? [];
        if (JSON.stringify(next) !== JSON.stringify(get().layers)) {
          set(closed(next));
        }
      };
      window.addEventListener("popstate", onPop);
      return () => {
        window.removeEventListener("popstate", onPop);
        clearTimeout(timer);
      };
    },
    open(layer: Layer) {
      write([...get().layers, prepare(layer)], "pushState");
    },
    /** いちばん上の画面を、別の画面に置き換える */
    replace(layer: Layer) {
      write([...get().layers.slice(0, -1), prepare(layer)], "replaceState");
    },
    close(count = 1) {
      const { layers } = get();
      const n = Math.min(count, layers.length);
      if (!n) return;
      set(closed(layers.slice(0, -n)));
      window.history.go(-n);
    },

    /** 検索の語があれば、検索の画面をいちばん下に加える */
    showSearch() {
      const { layers, query } = get();
      if (!query.trim() || layers.some((l) => l.name === "search")) return;
      const next: Layer[] = [{ name: "search" }, ...layers];
      // 「戻る」で1つずつ閉じられるよう、履歴の数も重なりの数に合わせる
      if (layers.length) write(next.slice(0, -1), "replaceState");
      write(next, "pushState");
    },

    setView: (view: View) => set({ view, bought: {}, multi: [] }),
    setQuery: (query: string) => set({ query, multi: [] }),
    markBought: (itemId: string, changeId: string) =>
      set((s) => ({ bought: { ...s.bought, [itemId]: changeId } })),
    unmarkBought: (changeIds: string[]) =>
      set((s) => ({
        bought: Object.fromEntries(
          Object.entries(s.bought).filter(([, c]) => !changeIds.includes(c)),
        ),
      })),
    toggleMulti: (id: string) => set((s) => ({ multi: toggle(s.multi, id) })),
    clearMulti: () => set({ multi: [] }),
    togglePick: (id: string) => set((s) => ({ picks: toggle(s.picks, id) })),
    addDraft: (draft: Draft) =>
      set((s) => ({
        drafts: [...s.drafts, draft],
        picks: [...s.picks, draft.id],
      })),

    showToast(text: string, changeIds: string[]) {
      clearTimeout(timer);
      set({ toast: { id: crypto.randomUUID(), text, changeIds } });
      timer = setTimeout(() => set({ toast: null }), TOAST_MS);
    },
    hideToast() {
      clearTimeout(timer);
      set({ toast: null });
    },
  };
}

export type Ui = ReturnType<typeof createUi>;
