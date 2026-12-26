import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Op, Snapshot } from "../../schema";
import { createOutbox } from "../outbox";
import { pantryQuery } from "../pantry-query";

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
  client.setQueryData(pantryQuery.queryKey, EMPTY);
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
    const outbox = createOutbox("user", client);
    const [first, second] = [removeOp(), removeOp()];
    outbox.push(first);
    outbox.push(second);
    await settle();
    expect(sentIds()).toEqual([first.ids, second.ids]);
    expect(outbox.store.getState()).toEqual({ ops: [], status: "idle" });
  });

  it("サーバーの一時的な失敗は、1度だけ送り直す", async () => {
    fetchMock.mockReturnValueOnce(reply(500)).mockReturnValueOnce(reply());
    const outbox = createOutbox("user", client);
    outbox.push(removeOp());
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(outbox.store.getState()).toEqual({ ops: [], status: "idle" });
  });

  it("送り直しても失敗したら、操作を残す", async () => {
    fetchMock.mockImplementation(() => reply(500));
    const outbox = createOutbox("user", client);
    const op = removeOp();
    outbox.push(op);
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(outbox.store.getState()).toEqual({ ops: [op], status: "failed" });
  });

  it("通信できない間の操作は、端末に保存する", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    const outbox = createOutbox("user", client);
    const op = removeOp();
    outbox.push(op);
    await settle();
    expect(savedOps()).toEqual([op]);
  });

  it("開き直した時に、端末に残った操作を送る", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    const op = removeOp();
    createOutbox("user", client).push(op);
    await settle();

    fetchMock.mockReset().mockImplementation(() => reply());
    const reopened = createOutbox("user", client);
    await reopened.store.persist.rehydrate();
    const synced = reopened.sync();
    await settle();
    expect(await synced).toBe(true);
    expect(sentIds()).toEqual([op.ids]);
    expect(savedOps()).toEqual([]);
  });

  it("ログインが切れていたら、操作を残してログイン画面へ移る", async () => {
    fetchMock.mockImplementation(() => reply(401));
    const outbox = createOutbox("user", client);
    const op = removeOp();
    outbox.push(op);
    await settle();
    expect(assign).toHaveBeenCalledWith("/login");
    expect(outbox.store.getState().ops).toEqual([op]);
  });

  it("サーバーが断った操作だけを捨て、次の操作を送る", async () => {
    fetchMock.mockReturnValueOnce(reply(400)).mockImplementation(() => reply());
    const outbox = createOutbox("user", client);
    const [refused, next] = [removeOp(), removeOp()];
    outbox.push(refused);
    outbox.push(next);
    await settle();
    expect(sentIds()).toEqual([refused.ids, next.ids]);
    expect(outbox.store.getState()).toEqual({ ops: [], status: "idle" });
  });
});

describe("引っ張って同期する", () => {
  it("読んでから10秒たつまでは、通信しない", async () => {
    const outbox = createOutbox("user", client);
    vi.advanceTimersByTime(9_999);
    expect(await outbox.refresh()).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("読んでから10秒たったら、読み直す", async () => {
    fetchMock.mockImplementation(() => reply());
    const outbox = createOutbox("user", client);
    vi.advanceTimersByTime(10_000);
    const refreshed = outbox.refresh();
    await settle();
    expect(await refreshed).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
