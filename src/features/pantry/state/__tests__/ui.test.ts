import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createUi } from "../ui";

beforeEach(() => {
  vi.stubGlobal("window", {
    history: { state: null, pushState() {}, replaceState() {}, go() {} },
  });
});
afterEach(() => vi.unstubAllGlobals());

const state = (ui: ReturnType<typeof createUi>) => ui.store.getState();

it("候補を開くと、渡した語から始め、前に選んだ食材と位置を消す", () => {
  const ui = createUi();
  ui.setCandidateQuery("前の語");
  ui.togglePick("ninjin");
  ui.anchors.set("add", { key: "ninjin", gap: 0 });
  ui.open({ name: "add", query: "ねぎ" });
  expect(state(ui)).toMatchObject({ candidateQuery: "ねぎ", picks: [] });
  expect(ui.anchors.has("add")).toBe(false);
});

it("候補を開くたびに、違う id を付ける", () => {
  const ui = createUi();
  ui.open({ name: "add" });
  ui.open({ name: "add" });
  const ids = state(ui).layers.map((l) => l.name === "add" && l.id);
  expect(new Set(ids).size).toBe(2);
});

it("状態の選択を開き直すと、その品の変えかけの値だけを消す", () => {
  const ui = createUi();
  const edit = { state: "nai", due: null } as const;
  ui.setEdit("a", edit);
  ui.setEdit("b", edit);
  ui.open({ name: "item", id: "a" });
  expect(state(ui).edits).toEqual({ b: edit });
});
