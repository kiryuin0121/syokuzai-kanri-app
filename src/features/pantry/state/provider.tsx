"use client";

import {
  focusManager,
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  use,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useStore } from "zustand";
import { toDay } from "../date";
import { applyOp } from "../model";
import type { Snapshot } from "../schema";
import { createActions } from "./actions";
import { createOutbox } from "./outbox";
import { pantryQuery, STALE_MS } from "./pantry-query";
import { createUi, type UiState } from "./ui";

type Value = {
  email: string;
  outbox: ReturnType<typeof createOutbox>;
  ui: ReturnType<typeof createUi>;
  actions: ReturnType<typeof createActions>;
  snapshot: Snapshot;
  syncedAt: number;
  now: number;
  today: string;
};

const PantryContext = createContext<Value | null>(null);

type Props = {
  user: { id: string; email: string };
  initial: Snapshot;
  now: number;
  children: ReactNode;
};

export function PantryProvider(props: Props) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }),
  );
  return (
    <QueryClientProvider client={client}>
      <Inner {...props} client={client} />
    </QueryClientProvider>
  );
}

function Inner({
  user,
  initial,
  now: serverNow,
  client,
  children,
}: Props & { client: QueryClient }) {
  const [core] = useState(() => {
    const outbox = createOutbox(user.id, client);
    const ui = createUi();
    return { outbox, ui, actions: createActions(outbox, ui, client) };
  });
  const { outbox, ui } = core;

  const { data, dataUpdatedAt } = useQuery({
    ...pantryQuery,
    initialData: initial,
    initialDataUpdatedAt: serverNow,
    // TanStack Query の自動の読み直しは使わず、下の effect で行う。
    // 自動の読み直しは、送り終えていない操作があることを知らず、在庫だけを読む。
    // 「操作を送る → 読む → 失敗したら伝える」を、outbox.sync の1つの流れで行うため
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });
  const ops = useStore(outbox.store, (s) => s.ops);
  const snapshot = useMemo(() => ops.reduce(applyOp, data), [ops, data]);

  useEffect(() => {
    void outbox.store.persist.rehydrate();
    if (outbox.store.getState().ops.length) void outbox.sync();
    const disconnect = ui.connectHistory();
    const sync = () => void outbox.sync();
    const unsubscribe = focusManager.subscribe((focused) => {
      const at = client.getQueryState(pantryQuery.queryKey)?.dataUpdatedAt ?? 0;
      if (focused && Date.now() - at > STALE_MS) sync();
    });
    window.addEventListener("online", sync);
    return () => {
      disconnect();
      unsubscribe();
      window.removeEventListener("online", sync);
    };
  }, [outbox, ui, client]);

  const now = useNow(serverNow);

  return (
    <PantryContext
      value={{
        ...core,
        email: user.email,
        snapshot,
        syncedAt: dataUpdatedAt,
        now,
        today: toDay(now),
      }}
    >
      {children}
    </PantryContext>
  );
}

/** 「今」の表示を進める間隔 */
const TICK_MS = 20_000;

/** 「今」「今日」の表示を、開いたままでも進める */
function useNow(initial: number) {
  const [now, setNow] = useState(initial);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, TICK_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return now;
}

export function usePantry() {
  const value = use(PantryContext);
  if (!value) throw new Error("PantryProvider の中で使ってください");
  return value;
}

export function useUi<T>(selector: (s: UiState) => T) {
  return useStore(usePantry().ui.store, selector);
}

export const useSyncStatus = () =>
  useStore(usePantry().outbox.store, (s) => s.status);
