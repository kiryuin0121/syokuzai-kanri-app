import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Op, Snapshot } from "../../schema";
import { createOutbox } from "../outbox";
import { PANTRY_KEY } from "../pantry-query";
import { createPantryStore } from "../store";

const EMPTY: Snapshot = { items: [], changes: [] };
const uuid = () => crypto.randomUUID();
const removeOp = () => ({
  opId: uuid(),
  type: "remove" as const,
  ids: [uuid()],
  changeIds: [uuid()],
  at: "2026-12-15T03:00:00.000Z",
});

/** 偽物にするのは、通信と、ブラウザにしかないものだけ */
const fetchMock = vi.fn<typeof fetch>();
const assign = vi.fn();
let saved: Map<string, string>;
let client: QueryClient;

const reply = (status = 200) =>
  Promise.resolve(
    status === 200 ? Response.json(EMPTY) : new Response(null, { status }),
  );
/** 送った操作の、品の id。在庫の読み直しは数えない */
const sentIds = () =>
  fetchMock.mock.calls.flatMap(([, init]) =>
    init?.body ? [JSON.parse(String(init.body)).ids] : [],
  );
const savedOps = (): Op[] =>
  JSON.parse(saved.get("pantry-outbox:user") ?? "null")?.state.ops;
function setup() {
  const store = createPantryStore("user");
  return { store, outbox: createOutbox(store, client) };
}
const kept = ({ store }: ReturnType<typeof setup>) => {
  const { ops, status } = store.getState();
  return { ops, status };
};
/** 送り直しの待ち時間まで進める */
const settle = () => vi.advanceTimersByTimeAsync(3_000);

beforeEach(() => {
  vi.useFakeTimers();
  saved = new Map();
  const localStorage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
    removeItem: (key: string) => void saved.delete(key),
  };
  vi.stubGlobal("window", { localStorage, location: { assign } });
  vi.stubGlobal("localStorage", localStorage);
  vi.stubGlobal("fetch", fetchMock);
  client = new QueryClient();
  client.setQueryData(PANTRY_KEY, EMPTY);
});

afterEach(() => {
  client.clear();
  fetchMock.mockReset();
  assign.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("操作を送る", () => {
  it("操作した順に、1つずつ送る", async () => {
    fetchMock.mockImplementation(() => reply());
    const app = setup();
    const { outbox } = app;
    const [first, second] = [removeOp(), removeOp()];
    outbox.push(first);
    outbox.push(second);
    await settle();
    expect(sentIds()).toEqual([first.ids, second.ids]);
    expect(kept(app)).toEqual({ ops: [], status: "idle" });
  });

  it("サーバーの一時的な失敗は、1度だけ送り直す", async () => {
    fetchMock.mockReturnValueOnce(reply(500)).mockReturnValueOnce(reply());
    const app = setup();
    const { outbox } = app;
    outbox.push(removeOp());
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(kept(app)).toEqual({ ops: [], status: "idle" });
  });

  it("送り直しても失敗したら、操作を残す", async () => {
    fetchMock.mockImplementation(() => reply(500));
    const app = setup();
    const { outbox } = app;
    const op = removeOp();
    outbox.push(op);
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(kept(app)).toEqual({ ops: [op], status: "failed" });
  });

  it("通信できない間の操作は、端末に保存する", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    const app = setup();
    const { outbox } = app;
    const op = removeOp();
    outbox.push(op);
    await settle();
    expect(savedOps()).toEqual([op]);
  });

  it("開き直した時に、端末に残った操作を送る", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    const op = removeOp();
    setup().outbox.push(op);
    await settle();

    fetchMock.mockReset().mockImplementation(() => reply());
    const { store, outbox: reopened } = setup();
    await store.persist.rehydrate();
    const synced = reopened.sync();
    await settle();
    expect(await synced).toBe(true);
    expect(sentIds()).toEqual([op.ids]);
    expect(savedOps()).toEqual([]);
  });

  it("ログインが切れていたら、操作を残してログイン画面へ移る", async () => {
    fetchMock.mockImplementation(() => reply(401));
    const app = setup();
    const { outbox } = app;
    const op = removeOp();
    outbox.push(op);
    await settle();
    expect(assign).toHaveBeenCalledWith("/login");
    expect(kept(app).ops).toEqual([op]);
  });

  it("サーバーが断った操作だけを捨て、次の操作を送る", async () => {
    fetchMock.mockReturnValueOnce(reply(400)).mockImplementation(() => reply());
    const app = setup();
    const { outbox } = app;
    const [refused, next] = [removeOp(), removeOp()];
    outbox.push(refused);
    outbox.push(next);
    await settle();
    expect(sentIds()).toEqual([refused.ids, next.ids]);
    expect(kept(app)).toEqual({ ops: [], status: "idle" });
  });
});

describe("引っ張って同期する", () => {
  it("読んでから10秒たつまでは、通信しない", async () => {
    const app = setup();
    const { outbox } = app;
    vi.advanceTimersByTime(9_999);
    expect(await outbox.refresh()).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("読んでから10秒たったら、読み直す", async () => {
    fetchMock.mockImplementation(() => reply());
    const app = setup();
    const { outbox } = app;
    vi.advanceTimersByTime(10_000);
    const refreshed = outbox.refresh();
    await settle();
    expect(await refreshed).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("読んでいる間に操作を送り終えたら、読み直して新しい在庫にする", async () => {
    const newer: Snapshot = { items: [], changes: [] };
    let answer = (_: Response) => {};
    fetchMock
      .mockReturnValueOnce(new Promise((r) => (answer = r)))
      .mockImplementation(() => reply());
    const { outbox } = setup();
    const synced = outbox.sync();
    await vi.advanceTimersByTimeAsync(0);
    outbox.push(removeOp());
    await settle();
    answer(Response.json(newer));
    await settle();
    expect(await synced).toBe(true);
    // 読む、送る、読み直す
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
