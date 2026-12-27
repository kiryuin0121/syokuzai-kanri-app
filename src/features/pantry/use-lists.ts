import { useIsPresent } from "motion/react";
import { useState } from "react";
import { CATALOG, type CatalogItem, compareItems } from "./catalog";
import {
  countByCategory,
  countToBuy,
  isSoon,
  isToBuy,
  matches,
  sortCategories,
} from "./model";
import type { Item } from "./schema";
import { usePantry, useUi } from "./state/provider";
import type { Draft } from "./state/ui";

export const withKey = (i: Item) => ({ ...i, key: i.id });

/** 在庫一覧に出す品と、数 */
export function useInventory(query = "") {
  const { snapshot, today } = usePantry();
  const view = useUi((s) => s.view);
  const bought = useUi((s) => s.bought);
  const { items } = snapshot;
  const soon = isSoon(today);
  const shown = query.trim()
    ? items.filter((i) => matches(i, query))
    : items.filter((i) =>
        view === "all"
          ? true
          : view === "buy"
            ? isToBuy(i) || bought[i.id]
            : soon(i),
      );
  return {
    items: shown.map(withKey),
    shownCategories: sortCategories(shown.map((i) => i.category)),
    allCategories: sortCategories(items.map((i) => i.category)),
    /** 左の欄に出す、分類ごとの買うものの数 */
    counts: countByCategory(items.filter(isToBuy)),
    /** 見出しに出す数。検索中は、見つかった品の中で数える */
    headCounts: countByCategory((query.trim() ? shown : items).filter(isToBuy)),
    buy: countToBuy(items),
    due: items.filter(soon).length,
    total: items.length,
  };
}

/** 複数選択の品。ほかの端末で外された品は除く */
export function useMultiItems() {
  const { snapshot } = usePantry();
  const multi = useUi((s) => s.multi);
  return multi.flatMap((id) => snapshot.items.find((i) => i.id === id) ?? []);
}

/** 在庫一覧に出す品と、数 */
export type Inventory = ReturnType<typeof useInventory>;

export type Candidate = {
  key: string;
  name: string;
  icon: string | null;
  category: string;
  subcategory: string | null;
  candidateId: string | null;
  createdAt: string;
};

const fromCatalog = ({ id, reading: _, ...c }: CatalogItem): Candidate => ({
  ...c,
  key: id,
  candidateId: id,
  createdAt: "",
});
const fromDraft = (draft: Draft): Candidate => ({
  key: draft.id,
  name: draft.name,
  icon: draft.icon,
  category: draft.category,
  subcategory: draft.subcategory,
  candidateId: null,
  createdAt: draft.createdAt,
});

/** 一覧にまだない候補と、選んだ食材 */
export function useCandidates(query: string) {
  const { snapshot } = usePantry();
  // 画面が閉じていく間は、加えた品が候補から抜ける動きを見せない
  const present = useIsPresent();
  const [stock, setStock] = useState(snapshot.items);
  if (present && stock !== snapshot.items) setStock(snapshot.items);
  const picks = useUi((s) => s.picks);
  const drafts = useUi((s) => s.drafts);
  const taken = new Set(stock.map((i) => i.candidateId));
  const all = [
    ...CATALOG.filter((c) => !taken.has(c.id)).map(fromCatalog),
    ...drafts.map(fromDraft),
  ].sort(compareItems);
  const items = all.filter((c) => matches(c, query));
  const byKey = new Map(all.map((c) => [c.key, c]));
  const picked = picks.flatMap((p) => byKey.get(p) ?? []);
  const notes = new Map(
    [...countByCategory(stock.filter((i) => i.candidateId))].map(([c, n]) => [
      c,
      `追加済みの${n}品は候補から除外されています`,
    ]),
  );
  return {
    items,
    picked,
    taken,
    notes: query.trim() ? undefined : notes,
    categories: sortCategories(items.map((i) => i.category)),
    allCategories: sortCategories(all.map((i) => i.category)),
    remaining: countByCategory(all),
  };
}

export type Candidates = ReturnType<typeof useCandidates>;
