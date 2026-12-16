"use client";

import {
  createContext,
  type ReactNode,
  use,
  useEffect,
  useSyncExternalStore,
} from "react";
import type { Layout } from "./layout";
import { LAYOUT_COOKIE } from "./layout";

const PC = "(min-width: 1024px)";
const DUO = "(min-width: 900px) and (min-height: 500px)";
const InitialContext = createContext<Layout>("sp");

const subscribe = (onChange: () => void) => {
  const list = [PC, DUO].map((q) => window.matchMedia(q));
  for (const m of list) m.addEventListener("change", onChange);
  return () => {
    for (const m of list) m.removeEventListener("change", onChange);
  };
};
const read = (): Layout =>
  window.matchMedia(PC).matches
    ? "pc"
    : window.matchMedia(DUO).matches
      ? "duo"
      : "sp";

/** サーバーで描く時の配置を渡す。次に開いた時のために、今の配置を覚えておく */
export function LayoutProvider({
  initial,
  children,
}: {
  initial: Layout;
  children: ReactNode;
}) {
  return (
    <InitialContext value={initial}>
      <Remember />
      {children}
    </InitialContext>
  );
}

function Remember() {
  const layout = useLayout();
  useEffect(() => {
    // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API のないブラウザでも動かす
    document.cookie = `${LAYOUT_COOKIE}=${layout}; path=/; max-age=31536000; samesite=lax`;
  }, [layout]);
  return null;
}

/** 1024px 以上は PC、iPhone Duo を開いて横にした大きさは duo、それより小さければ SP */
export function useLayout() {
  const initial = use(InitialContext);
  return useSyncExternalStore(subscribe, read, () => initial);
}
