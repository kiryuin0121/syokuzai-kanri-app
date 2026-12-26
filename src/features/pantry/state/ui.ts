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
  | { name: "add"; place?: string; id: string }
  | { name: "register" }
  | { name: "settings" }
  | { name: "qr" }
  | { name: "delete" };

/** 開く時に渡す値。候補の画面は、はじめの検索の語も渡せる */
export type Opening =
  | Exclude<Layer, { name: "add" }>
  | { name: "add"; place?: string; query?: string };

export type LayerName = Layer["name"];

/** 候補にない食材として登録した、一覧に加える前の品 */
export type Draft = Omit<Item, "updatedAt">;

/** 状態の選択の、決定する前の値 */
export type Edit = Pick<Item, "state" | "due">;

/** 画面の先頭にある品と、その品までの間 */
type Anchor = { key: string; gap: number };

export type Toast = { id: string; text: string; changeIds: string[] };

export type UiState = {
  view: View;
  /** 買うものの表示で「買った」にした品と、その記録の id */
  bought: Record<string, string>;
  /** 在庫の検索の語 */
  query: string;
  /** 候補の検索の語 */
  candidateQuery: string;
  /** 状態の選択で変えかけの値。名前は品の id */
  edits: Record<string, Edit>;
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
    candidateQuery: "",
    edits: {},
    multi: [],
    layers: [],
    picks: [],
    drafts: [],
    toast: null,
  }));
  const { getState: get, setState: set } = store;
  /** 配置が変わっても引き継ぐ、一覧の位置。画面の表示には使わないので、store に入れない */
  const anchors = new Map<"home" | "add", Anchor>();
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

  /** 前に開いた時の途中の値を消す。候補の画面は、閉じていく途中の画面も使い回さずに開く */
  const prepare = (opening: Opening): Layer => {
    if (opening.name === "search") set({ query: "" });
    if (opening.name === "item") {
      const { [opening.id]: _, ...edits } = get().edits;
      set({ edits });
    }
    if (opening.name !== "add") return opening;
    const { query = "", ...layer } = opening;
    anchors.delete("add");
    set({ candidateQuery: query, picks: [], drafts: [] });
    return { ...layer, id: crypto.randomUUID() };
  };

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((v) => v !== id) : [...list, id];

  return {
    store,
    anchors,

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
    open(layer: Opening) {
      write([...get().layers, prepare(layer)], "pushState");
    },
    /** いちばん上の画面を、別の画面に置き換える */
    replace(layer: Opening) {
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
    setCandidateQuery: (candidateQuery: string) => set({ candidateQuery }),
    setEdit: (id: string, edit: Edit) =>
      set((s) => ({ edits: { ...s.edits, [id]: edit } })),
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
