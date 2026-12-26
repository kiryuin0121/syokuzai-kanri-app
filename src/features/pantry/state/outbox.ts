import type { QueryClient } from "@tanstack/react-query";
import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import type { Op } from "../schema";
import { ApiError, sendOp } from "./api";
import { pantryQuery } from "./pantry-query";

const { queryKey } = pantryQuery;

type OutboxState = {
  /** まだサーバーへ送り終えていない操作。古い順 */
  ops: Op[];
  status: "idle" | "syncing" | "failed";
};

/** 在庫を読んでからこの間は、引っ張っても読み直さない */
const FRESH_MS = 10_000;

const storageKey = (userId: string) => `pantry-outbox:${userId}`;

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
 *
 * Zustand は store を1つにまとめることを勧めているが、ui（ui.ts）とは分ける。
 * こちらだけを利用者ごとに端末へ保存するため。まとめると、検索の文字を打つたびに保存が走り、
 * ログアウトで消す範囲も選び分けることになる。2つに同じ値は持たない
 */
export function createOutbox(userId: string, client: QueryClient) {
  const store = createStore<OutboxState>()(
    persist(() => ({ ops: [], status: "idle" }) as OutboxState, {
      name: storageKey(userId),
      partialize: ({ ops }) => ({ ops }),
      // サーバーで描いた画面と食い違わないよう、表示した後に読み込む
      skipHydration: true,
    }),
  );

  let running: Promise<boolean> | null = null;

  async function flush() {
    for (;;) {
      const [op] = store.getState().ops;
      if (!op) return;
      try {
        const snapshot = await withRetry(() => sendOp(op));
        await client.cancelQueries({ queryKey });
        client.setQueryData(queryKey, snapshot);
        // 同じ操作は2度当てても結果が変わらない。新しい在庫が画面に届いてから外す
        await wait(30);
      } catch (e) {
        if (!isRejected(e)) throw e;
        void client.invalidateQueries({ queryKey });
      }
      store.setState((s) => ({ ops: s.ops.filter((o) => o.opId !== op.opId) }));
    }
  }

  function run(refetch: boolean) {
    running ??= (async () => {
      store.setState({ status: "syncing" });
      try {
        await flush();
        if (refetch) {
          await client.fetchQuery({
            ...pantryQuery,
            staleTime: 0,
          });
        }
        store.setState({ status: "idle" });
        return true;
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          window.location.assign("/login");
        }
        store.setState({ status: "failed" });
        return false;
      } finally {
        running = null;
      }
    })();
    return running;
  }

  /** 読んだばかりで、送る操作もない */
  function isFresh() {
    const { ops, status } = store.getState();
    const at = client.getQueryState(queryKey)?.dataUpdatedAt ?? 0;
    const age = Date.now() - at;
    return age >= 0 && age < FRESH_MS && !ops.length && status === "idle";
  }

  return {
    store,
    isFresh,
    push(op: Op) {
      store.setState((s) => ({ ops: [...s.ops, op] }));
      void run(false).then((ok) => {
        // 送り終える直前に加わった操作が残っていれば、続けて送る
        if (ok && store.getState().ops.length) void run(false);
      });
    },
    /** たまった操作を送り、最新の在庫を読み直す */
    sync: () => run(true),
    /** 引っ張った時の同期。最新の状態なら、通信せずに済ませる */
    refresh: async () => isFresh() || run(true),
    clear() {
      store.setState({ ops: [], status: "idle" });
      store.persist.clearStorage();
    },
  };
}

export type Outbox = ReturnType<typeof createOutbox>;
