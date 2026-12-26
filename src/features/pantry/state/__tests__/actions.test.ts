import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CATALOG } from "../../catalog";
import {
  addSchema,
  type Item,
  removeSchema,
  type Snapshot,
  undoSchema,
  updateSchema,
} from "../../schema";
import { createActions } from "../actions";
import { createOutbox } from "../outbox";
import { PANTRY_KEY } from "../pantry-query";
import { createPantryStore } from "../store";
import { createUi } from "../ui";

const AT = "2026-12-15T03:00:00.000Z";
const MANY = 201;

/** サーバーと同じ検証。通らない操作は、断られて捨てられる */
const SCHEMA = {
  add: addSchema,
  update: updateSchema,
  remove: removeSchema,
  undo: undoSchema,
};

const stock: Item[] = CATALOG.slice(0, MANY).map(
  ({ id, reading: _, ...c }) => ({
    ...c,
    id: crypto.randomUUID(),
    candidateId: id,
    state: "aru",
    due: null,
    createdAt: AT,
    updatedAt: AT,
  }),
);

function setup(items: Item[]) {
  const client = new QueryClient();
  client.setQueryData<Snapshot>(PANTRY_KEY, { items, changes: [] });
  const store = createPantryStore("user");
  const outbox = createOutbox(store, client);
  const ui = createUi(store);
  return { store, ui, actions: createActions(store, outbox, ui, client) };
}

const opsOf = ({ store }: ReturnType<typeof setup>) => store.getState().ops;
const refused = (ops: ReturnType<typeof opsOf>) =>
  ops.filter((op) => !SCHEMA[op.type].safeParse(op).success);

beforeEach(() => {
  vi.useFakeTimers();
  const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  vi.stubGlobal("window", { localStorage });
  vi.stubGlobal("localStorage", localStorage);
  // 送り終えないままにして、たまった操作を見る
  vi.stubGlobal("fetch", () => new Promise(() => {}));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("201品を加えても、サーバーが受け取れる大きさで送る", () => {
  const app = setup([]);
  for (const c of CATALOG.slice(0, MANY)) app.ui.togglePick(c.id);
  app.actions.addPicked(0);
  vi.advanceTimersByTime(0);
  const ops = opsOf(app);
  expect(refused(ops)).toEqual([]);
  const sent = ops.flatMap((op) => (op.type === "add" ? op.items : []));
  expect(sent.map((i) => i.candidateId)).toEqual(
    stock.map((i) => i.candidateId),
  );
});

it("201品の状態をまとめて変えても、すべて送る", () => {
  const app = setup(stock);
  app.actions.saveMany(stock, "nai");
  const ops = opsOf(app);
  expect(refused(ops)).toEqual([]);
  const sent = ops.flatMap((op) => (op.type === "update" ? op.updates : []));
  expect(sent.map((u) => u.id)).toEqual(stock.map((i) => i.id));
});

it("201品をまとめて外しても、すべて送る", () => {
  const app = setup(stock);
  app.actions.removeItems(stock);
  const ops = opsOf(app);
  expect(refused(ops)).toEqual([]);
  const sent = ops.flatMap((op) => (op.type === "remove" ? op.ids : []));
  expect(sent).toEqual(stock.map((i) => i.id));
});

it("201品の変更を、1度の「元に戻す」ですべて戻す", () => {
  const app = setup(stock);
  app.actions.removeItems(stock);
  app.actions.undoToast();
  const ops = opsOf(app);
  expect(refused(ops)).toEqual([]);
  const made = ops.flatMap((op) => (op.type === "remove" ? op.changeIds : []));
  const undone = ops.flatMap((op) => (op.type === "undo" ? op.changeIds : []));
  expect(undone).toEqual(made);
});

it("200品までは、1つの操作で送る", () => {
  const app = setup(stock);
  app.actions.removeItems(stock.slice(0, 200));
  expect(opsOf(app)).toHaveLength(1);
});
