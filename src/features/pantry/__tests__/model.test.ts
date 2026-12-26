import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATALOG, CATALOG_BY_ID, isPlace, withCatalog } from "../catalog";
import SOURCE from "../catalog-data.json";
import { dueLabel, isDueSoon, toDay } from "../date";
import {
  applyOp,
  countToBuy,
  groupUpdates,
  itemsBefore,
  matches,
  similarCandidate,
} from "../model";
import { addSchema, type Op, type Snapshot } from "../schema";

const AT = "2026-12-15T03:00:00.000Z";
const uuid = () => crypto.randomUUID();
const empty: Snapshot = { items: [], changes: [] };

function addOp(...ids: string[]): Extract<Op, { type: "add" }> {
  return {
    opId: uuid(),
    type: "add",
    at: AT,
    changeIds: ids.map(uuid).sort(),
    items: ids.map((key) => {
      const c = CATALOG_BY_ID.get(key);
      if (!c) throw new Error(key);
      const { id, reading: _, ...rest } = c;
      return { ...rest, id: uuid(), candidateId: id, state: "aru", due: null };
    }),
  };
}

describe("操作を在庫に当てる", () => {
  it("加えた品は候補の順に並び、記録は選んだ順に残る", () => {
    const s = applyOp(empty, addOp("tofu", "ninjin"));
    expect(s.items.map((i) => i.name)).toEqual(["にんじん", "豆腐"]);
    expect(s.changes.map((c) => c.after?.name)).toEqual(["豆腐", "にんじん"]);
  });

  it("同じ操作を2度当てても、結果は変わらない", () => {
    const op = addOp("ninjin");
    const once = applyOp(empty, op);
    expect(applyOp(once, op)).toEqual(once);
  });

  it("一覧にある候補は、重ねて加えない", () => {
    const s = applyOp(applyOp(empty, addOp("ninjin")), addOp("ninjin"));
    expect(s.items).toHaveLength(1);
  });

  it("状態を変えて、元に戻せる", () => {
    const before = applyOp(empty, addOp("ninjin"));
    const changeIds = [uuid()];
    const after = applyOp(before, {
      opId: uuid(),
      type: "update",
      at: "2026-12-15T04:00:00.000Z",
      changeIds,
      bought: false,
      updates: [{ id: before.items[0].id, state: "nai", due: "2026-12-18" }],
    });
    expect(countToBuy(after.items)).toBe(1);
    expect(after.items[0].due).toBe("2026-12-18");
    const undone = applyOp(after, { opId: uuid(), type: "undo", changeIds });
    expect(undone).toEqual(before);
  });

  it("外した品を、元に戻せる", () => {
    const before = applyOp(empty, addOp("ninjin", "tofu"));
    const changeIds = [uuid()];
    const ids = [before.items[0].id];
    const after = applyOp(before, {
      opId: uuid(),
      type: "remove",
      at: AT,
      changeIds,
      ids,
    });
    expect(after.items.map((i) => i.name)).toEqual(["豆腐"]);
    const undone = applyOp(after, { opId: uuid(), type: "undo", changeIds });
    expect(undone.items).toEqual(before.items);
  });
});

describe("まとめて書き込む組", () => {
  const u = (id: string, state: "aru" | "nai", due: string | null = null) => ({
    id,
    state,
    due,
  });

  it("状態と期限が同じ品を、1組にする", () => {
    expect(
      groupUpdates([
        u("a", "nai"),
        u("b", "nai", "2026-12-20"),
        u("c", "nai"),
        u("d", "aru"),
      ]),
    ).toEqual([
      { state: "nai", due: null, ids: ["a", "c"] },
      { state: "nai", due: "2026-12-20", ids: ["b"] },
      { state: "aru", due: null, ids: ["d"] },
    ]);
  });

  it("同じ品が2度あれば、後の内容だけにする", () => {
    expect(groupUpdates([u("a", "nai"), u("a", "aru")])).toEqual([
      { state: "aru", due: null, ids: ["a"] },
    ]);
  });

  it("何もなければ、組もない", () => {
    expect(groupUpdates([])).toEqual([]);
  });

  it("同じ品を2度変えていたら、最初に変える前へ戻す", () => {
    const [first, second] = applyOp(empty, addOp("ninjin", "tofu")).items;
    const before = itemsBefore([
      { itemId: "a", before: first },
      { itemId: "a", before: second },
      { itemId: "b", before: null },
    ]);
    expect([...before]).toEqual([
      ["a", first],
      ["b", null],
    ]);
  });
});

describe("日付", () => {
  it("日本時間で日が変わる", () => {
    expect(toDay("2026-12-14T14:59:59Z")).toBe("2026-12-14");
    expect(toDay("2026-12-14T15:00:00Z")).toBe("2026-12-15");
  });

  it.each([
    ["2026-12-14", "期限切れ", true],
    ["2026-12-15", "今日まで", true],
    ["2026-12-18", "あと3日", true],
    ["2026-12-19", "12/19", false],
  ])("期限 %s は「%s」", (due, label, soon) => {
    expect(dueLabel(due, "2026-12-15")).toBe(label);
    expect(isDueSoon(due, "2026-12-15")).toBe(soon);
  });
});

describe("検索", () => {
  const carrot = { name: "にんじん", candidateId: "ninjin" };
  const tofu = { name: "豆腐", candidateId: "tofu" };

  it("ひらがなとカタカナを区別しない", () => {
    expect(matches(carrot, "ニン")).toBe(true);
  });
  it("2文字以上なら読みでも見つかる", () => {
    expect(matches(tofu, "とう")).toBe(true);
    expect(matches(tofu, "と")).toBe(false);
  });
  it("登録する名前に似た候補を返す", () => {
    expect(similarCandidate("ニンジン", new Set())?.id).toBe("ninjin");
    expect(similarCandidate("ニンジン", new Set(["ninjin"]))).toBeNull();
    expect(similarCandidate("ビーツ", new Set())).toBeNull();
  });
});

it("候補は「id 表示名 読み」の形で書かれている", () => {
  const lines = SOURCE.flatMap((s) => s.items);
  expect(lines.filter((l) => !/^[a-z0-9]+ \S+ \S+$/.test(l))).toEqual([]);
});

it("候補の id と名前は重ならない", () => {
  expect(new Set(CATALOG.map((c) => c.id)).size).toBe(CATALOG.length);
  expect(new Set(CATALOG.map((c) => c.name)).size).toBe(CATALOG.length);
});

it("すべての候補に絵のファイルがある", () => {
  const missing = CATALOG.filter(
    (c) => !existsSync(`public/icons/${c.icon}.webp`),
  );
  expect(missing).toEqual([]);
});

it("候補の品の絵と分類は目録で決まり、自分で登録した品は変わらない", () => {
  const icon = null;
  const old = { icon, category: "調味料・油・粉", subcategory: null };
  expect(withCatalog({ candidateId: "renkon", ...old })).toMatchObject({
    icon: "renkon",
    category: "野菜",
    subcategory: "根もの・いも",
  });
  expect(withCatalog({ candidateId: "jam", ...old })).toMatchObject({
    category: "主食",
    subcategory: "パン",
  });
  const mine = {
    candidateId: null,
    icon,
    category: "野菜",
    subcategory: "葉もの",
  };
  expect(withCatalog(mine)).toEqual(mine);
});

it("なくなった分類にある自分の品は、今の分類へ移る", () => {
  const item = { candidateId: null, icon: null, subcategory: null };
  expect(withCatalog({ ...item, category: "冷凍" })).toMatchObject({
    category: "冷凍食品",
    subcategory: null,
  });
  expect(withCatalog({ ...item, category: "乾物・海藻・漬物" })).toMatchObject({
    category: "乾物・漬物",
    subcategory: "乾物",
  });
});

it("自分で登録した品が置かれうる分類は、すべて今の分類にある", () => {
  for (const category of [
    "果物",
    "主食",
    "冷凍",
    "乾物・海藻・漬物",
    "調味料・油・粉",
  ]) {
    const moved = withCatalog({
      candidateId: null,
      icon: null,
      category,
      subcategory: null,
    });
    expect(isPlace(moved)).toBe(true);
  }
});

it("目録を変える前に端末に残った追加も、今の目録の名前と分類で受け取る", () => {
  const parsed = addSchema.parse({
    items: [
      {
        id: uuid(),
        candidateId: "tsunakan",
        name: "ツナ・さば缶",
        icon: "tsunakan",
        category: "乾物・海藻・漬物",
        subcategory: null,
        state: "aru",
        due: null,
      },
    ],
    changeIds: [uuid()],
    at: AT,
  });
  expect(parsed.items[0]).toMatchObject({
    name: "ツナ缶",
    category: "缶詰",
    subcategory: null,
  });
});
