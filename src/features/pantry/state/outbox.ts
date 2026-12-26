import type { QueryClient } from "@tanstack/react-query";
import type { Op } from "../schema";
import { ApiError, fetchSnapshot, sendOp } from "./api";
import { createPantryQuery, PANTRY_KEY } from "./pantry-query";
import type { PantryStore } from "./store";

export type OutboxState = {
  /** まだサーバーへ送り終えていない操作。古い順 */
  ops: Op[];
  status: "idle" | "syncing" | "failed";
};

export const initialOutbox: OutboxState = { ops: [], status: "idle" };

/** 在庫を読んでからこの間は、引っ張っても読み直さない */
const FRESH_MS = 10_000;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 送り直しても通らない誤り。操作を捨てて、サーバーの在庫に合わせる */
const isRejected = (e: unknown) =>
  e instanceof ApiError && [400, 404, 409, 413, 415, 422].includes(e.status);

async function withRetry<T>(run: () => Promise<T>) {
  for (let n = 0; ; n++) {
    try {
      return await run();
    } catch (e) {
      if (n >= 1 || (e instanceof ApiError && e.status < 500)) throw e;
      await wait(800);
    }
  }
}

/**
 * 操作はすぐ画面に当て、裏で1つずつ順に送る。
 * 送り終えていない操作は localStorage に残るので、通信が切れても、画面を閉じても失われない。
 * 在庫の取得は、いつも先に操作を送ってから行う。読み直す時の判断は TanStack Query に任せる
 */
export function createOutbox(store: PantryStore, client: QueryClient) {
  let flushing: Promise<boolean> | null = null;
  /** 送り終えた操作の数。在庫を読む間に増えたら、読んだ在庫は古い */
  let sent = 0;

  /** たまった操作を順に送る。サーバーに断られた操作があれば true */
  async function sendAll() {
    let rejected = false;
    for (;;) {
      const [op] = store.getState().ops;
      if (!op) return rejected;
      try {
        const snapshot = await withRetry(() => sendOp(op));
        client.setQueryData(PANTRY_KEY, snapshot);
        // 同じ操作は2度当てても結果が変わらない。新しい在庫が画面に届いてから外す
        await wait(30);
      } catch (e) {
        if (!isRejected(e)) throw e;
        rejected = true;
      }
      sent++;
      store.setState((s) => ({ ops: s.ops.filter((o) => o.opId !== op.opId) }));
    }
  }

  /** 送っている途中なら、それが終わるのを待つ */
  function flush() {
    flushing ??= sendAll().finally(() => {
      flushing = null;
    });
    return flushing;
  }

  /** 同期の様子を store に残しながら行う */
  async function track<T>(run: () => Promise<T>) {
    store.setState({ status: "syncing" });
    try {
      const result = await run();
      store.setState({ status: "idle" });
      return result;
    } catch (e) {
      store.setState({ status: "failed" });
      if (e instanceof ApiError && e.status === 401) {
        window.location.assign("/login");
      }
      throw e;
    }
  }

  const query = createPantryQuery((signal) =>
    track(async () => {
      for (;;) {
        await flush();
        const before = sent;
        const snapshot = await withRetry(() => fetchSnapshot(signal));
        if (sent === before) return snapshot;
      }
    }),
  );

  /** たまった操作を送り、最新の在庫を読み直す */
  const sync = () =>
    client.fetchQuery({ ...query, staleTime: 0 }).then(
      () => true,
      () => false,
    );

  /** 読んだばかりで、送る操作もない */
  function isFresh() {
    const { ops, status } = store.getState();
    const at = client.getQueryState(PANTRY_KEY)?.dataUpdatedAt ?? 0;
    const age = Date.now() - at;
    return age >= 0 && age < FRESH_MS && !ops.length && status === "idle";
  }

  return {
    query,
    isFresh,
    push(op: Op) {
      store.setState((s) => ({ ops: [...s.ops, op] }));
      track(flush).then(
        (rejected) => {
          // 送り終える直前に加わった操作が残っていれば、在庫の取得の前に送る
          if (rejected || store.getState().ops.length)
            void client.invalidateQueries({ queryKey: PANTRY_KEY });
        },
        () => {},
      );
    },
    sync,
    /** 引っ張った時の同期。最新の状態なら、通信せずに済ませる */
    refresh: async () => isFresh() || sync(),
    clear() {
      store.setState(initialOutbox);
      store.persist.clearStorage();
    },
  };
}

export type Outbox = ReturnType<typeof createOutbox>;
