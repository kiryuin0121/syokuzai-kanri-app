"use client";

import {
  createContext,
  type ReactNode,
  use,
  useSyncExternalStore,
} from "react";

const QUERY = "(min-width: 1024px)";
const InitialContext = createContext(false);

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

/** サーバーで描く時の配置を、端末の種類から決めて渡す */
export function ViewportProvider({
  initialPc,
  children,
}: {
  initialPc: boolean;
  children: ReactNode;
}) {
  return <InitialContext value={initialPc}>{children}</InitialContext>;
}

/** 1024px 以上なら PC の配置にする */
export function useIsPc() {
  const initial = use(InitialContext);
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => initial,
  );
}
