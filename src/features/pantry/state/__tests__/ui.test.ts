import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPantryStore } from "../store";
import { createUi } from "../ui";

beforeEach(() => {
  const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  vi.stubGlobal("localStorage", localStorage);
  vi.stubGlobal("window", {
    localStorage,
    history: { state: null, pushState() {}, replaceState() {}, go() {} },
  });
});
afterEach(() => vi.unstubAllGlobals());

function setup() {
  const store = createPantryStore("user");
  return { ui: createUi(store), state: () => store.getState() };
}

it("候補を開くと、渡した語から始め、前に選んだ食材と位置を消す", () => {
  const { ui, state } = setup();
  ui.setCandidateQuery("前の語");
  ui.togglePick("ninjin");
  ui.anchors.set("add", { key: "ninjin", gap: 0 });
  ui.open({ name: "add", query: "ねぎ" });
  expect(state()).toMatchObject({ candidateQuery: "ねぎ", picks: [] });
  expect(ui.anchors.has("add")).toBe(false);
});

it("候補を開くたびに、違う id を付ける", () => {
  const { ui, state } = setup();
  ui.open({ name: "add" });
  ui.open({ name: "add" });
  const ids = state().layers.map((l) => l.name === "add" && l.id);
  expect(new Set(ids).size).toBe(2);
});

it("状態の選択を開き直すと、その品の変えかけの値だけを消す", () => {
  const { ui, state } = setup();
  const edit = { state: "nai", due: null } as const;
  ui.setEdit("a", edit);
  ui.setEdit("b", edit);
  ui.open({ name: "item", id: "a" });
  expect(state().edits).toEqual({ b: edit });
});
