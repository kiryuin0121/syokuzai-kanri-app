import { describe, expect, it } from "vitest";
import { nameSchema, removeSchema, updateSchema } from "../schema";

const AT = "2026-12-15T03:00:00.000Z";
const uuids = (n: number) =>
  Array.from({ length: n }, () => crypto.randomUUID());
const removal = (ids: number, changeIds = ids) => ({
  ids: uuids(ids),
  changeIds: uuids(changeIds),
  at: AT,
});
const update = (change: object) => ({
  updates: [{ id: crypto.randomUUID(), state: "aru", due: null, ...change }],
  bought: false,
  changeIds: uuids(1),
  at: AT,
});

describe("1度に送れる品の数", () => {
  it.each([
    [0, false],
    [1, true],
    [200, true],
    [201, false],
  ])("%i品", (count, valid) => {
    expect(removeSchema.safeParse(removal(count)).success).toBe(valid);
  });

  it("品と記録の数が合わなければ断る", () => {
    expect(removeSchema.safeParse(removal(2, 1)).success).toBe(false);
  });
});

describe("品の名前", () => {
  it.each([
    ["空", "", false],
    ["空白だけ", "　 ", false],
    ["20文字", "あ".repeat(20), true],
    ["21文字", "あ".repeat(21), false],
  ])("%s", (_, name, valid) => {
    expect(nameSchema.safeParse(name).success).toBe(valid);
  });

  it("前後の空白を除く", () => {
    expect(nameSchema.parse(" ビーツ ")).toBe("ビーツ");
  });
});

describe("状態と期限の変更", () => {
  it.each([
    ["期限なし", { due: null }, true],
    ["ある日付", { due: "2028-02-29" }, true],
    ["ない日付", { due: "2027-02-29" }, false],
    ["決まっていない状態", { state: "many" }, false],
  ])("%s", (_, change, valid) => {
    expect(updateSchema.safeParse(update(change)).success).toBe(valid);
  });
});
