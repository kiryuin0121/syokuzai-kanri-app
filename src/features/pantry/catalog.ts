import SOURCE from "./catalog-data.json";

/**
 * アプリが用意する食材の候補。中身は catalog-data.json にあり、並びは、そのまま画面の並びになる。
 * 1品は「id 表示名 読み」。id は絵のファイル名（public/icons/{id}.webp）を兼ねる。
 */
export type CatalogItem = {
  id: string;
  name: string;
  reading: string;
  icon: string;
  category: string;
  subcategory: string | null;
};

export const CATALOG: CatalogItem[] = SOURCE.flatMap(
  ({ category, subcategory, items }) =>
    items.map((line) => {
      const [id, name, reading] = line.split(" ");
      return {
        id,
        name,
        reading,
        icon: id,
        category,
        subcategory,
      };
    }),
);

export const CATALOG_BY_ID = new Map(CATALOG.map((c) => [c.id, c]));

/** 登録で選べる絵 */
export const ICONS = CATALOG.map((c) => c.icon);

/** 分類を見直す前の分類。自分で登録した品は、ここから今の分類へ移して表す */
const MOVED_PLACES = new Map(
  (
    [
      ["果物", "果物", "通年"],
      ["主食", "主食", "その他"],
      ["冷凍", "冷凍食品", null],
      ["乾物・海藻・漬物", "乾物・漬物", "乾物"],
      ["調味料・油・粉", "調味料・油・粉", "基本"],
    ] as const
  ).map(([from, category, subcategory]) => [
    placeKey({ category: from, subcategory: null }),
    { category, subcategory },
  ]),
);

/** 候補の品の絵と分類は、保存した値ではなく目録で決める */
export const withCatalog = <
  T extends {
    candidateId: string | null;
    icon: string | null;
    category: string;
    subcategory: string | null;
  },
>(
  item: T,
): T => {
  const c = CATALOG_BY_ID.get(item.candidateId ?? "");
  if (c) {
    return {
      ...item,
      icon: c.icon,
      category: c.category,
      subcategory: c.subcategory,
    };
  }
  return { ...item, ...MOVED_PLACES.get(placeKey(item)) };
};

/** 大分類の順 */
export const CATEGORIES = [...new Set(SOURCE.map((s) => s.category))];

/** 登録で選べる分類。画面の並びと同じ順 */
export const PLACES = SOURCE.map(({ category, subcategory }) => ({
  category,
  subcategory,
  label: subcategory ? `${category} / ${subcategory}` : category,
}));

const placeOrder = new Map(PLACES.map((p, i) => [placeKey(p), i]));
const catalogOrder = new Map(CATALOG.map((c, i) => [c.id, i]));

export function placeKey(p: { category: string; subcategory: string | null }) {
  return `${p.category}\n${p.subcategory ?? ""}`;
}

export function isPlace(p: { category: string; subcategory: string | null }) {
  return placeOrder.has(placeKey(p));
}

type Sortable = {
  category: string;
  subcategory: string | null;
  candidateId: string | null;
  createdAt: string;
};

/** 分類の順 → 候補の順 → 自分で登録した品（登録した順） */
export function compareItems(a: Sortable, b: Sortable) {
  const place =
    (placeOrder.get(placeKey(a)) ?? 999) - (placeOrder.get(placeKey(b)) ?? 999);
  if (place) return place;
  const order =
    (catalogOrder.get(a.candidateId ?? "") ?? 999) -
    (catalogOrder.get(b.candidateId ?? "") ?? 999);
  return order || a.createdAt.localeCompare(b.createdAt);
}
