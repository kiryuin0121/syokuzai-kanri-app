"use client";

import {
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
import type { StaticParts } from "../static-parts";
import { createActions } from "./actions";
import { createOutbox } from "./outbox";
import { createPantryStore, type PantryState, type PantryStore } from "./store";
import { createUi } from "./ui";

type Value = {
  parts: StaticParts;
  email: string;
  store: PantryStore;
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
  parts: StaticParts;
  initial: Snapshot;
  now: number;
  children: ReactNode;
};

export function PantryProvider(props: Props) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Inner {...props} client={client} />
    </QueryClientProvider>
  );
}

function Inner({
  user,
  parts,
  initial,
  now: serverNow,
  client,
  children,
}: Props & { client: QueryClient }) {
  const [core] = useState(() => {
    const store = createPantryStore(user.id);
    const outbox = createOutbox(store, client);
    const ui = createUi(store);
    const actions = createActions(store, outbox, ui, client);
    return { store, outbox, ui, actions };
  });
  const { store, outbox, ui } = core;

  const { data, dataUpdatedAt } = useQuery({
    ...outbox.query,
    initialData: initial,
    initialDataUpdatedAt: serverNow,
    refetchOnMount: false,
  });
  const ops = useStore(store, (s) => s.ops);
  const snapshot = useMemo(() => ops.reduce(applyOp, data), [ops, data]);

  useEffect(() => {
    void store.persist.rehydrate();
    if (store.getState().ops.length) void outbox.sync();
    return ui.connectHistory();
  }, [store, outbox, ui]);

  const now = useNow(serverNow);

  return (
    <PantryContext
      value={{
        ...core,
        parts,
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

export function useUi<T>(selector: (s: PantryState) => T) {
  return useStore(usePantry().store, selector);
}

export const useSyncStatus = () => useStore(usePantry().store, (s) => s.status);
