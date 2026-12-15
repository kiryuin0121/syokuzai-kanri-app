import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATALOG, CATALOG_BY_ID, withCatalogIcon } from "../catalog";
import { dueLabel, isDueSoon, toDay, whenLabel } from "../date";
import { applyOp, countToBuy, matches, similarCandidate } from "../model";
import type { Op, Snapshot } from "../schema";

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

  it("変えた時刻は、今・時刻・昨日・日付で表す", () => {
    const now = Date.parse("2026-12-15T12:00:00+09:00");
    expect(whenLabel("2026-12-15T11:59:30+09:00", now)).toBe("今");
    expect(whenLabel("2026-12-15T08:05:00+09:00", now)).toBe("8:05");
    expect(whenLabel("2026-12-14T23:00:00+09:00", now)).toBe("昨日");
    expect(whenLabel("2026-12-01T23:00:00+09:00", now)).toBe("12/1");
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

it("候補の品の絵は目録で決まり、自分で登録した品の絵は変わらない", () => {
  const icon = null;
  expect(withCatalogIcon({ candidateId: "renkon", icon }).icon).toBe("renkon");
  expect(withCatalogIcon({ candidateId: null, icon }).icon).toBeNull();
});
