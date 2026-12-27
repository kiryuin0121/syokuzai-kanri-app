"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";
import { usePantry } from "../state/provider";
import { offsetIn } from "./position";

/** 見ていた品を覚え、端末の開閉や回転で並びが変わっても、同じ品を先頭に見せる */
export function useScrollMemory(
  name: "home" | "add",
  ref: RefObject<HTMLElement | null>,
) {
  const { anchors } = usePantry().ui;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** 引き継いで合わせた位置。ここから動くまでは、覚えた品を変えない */
  const restored = useRef<number | null>(null);

  /** 先頭に見えている品を覚える */
  const remember = useCallback(() => {
    const box = ref.current;
    if (!box?.isConnected || box.inert || box.closest("[inert]")) return;
    const top = box.scrollTop;
    if (restored.current !== null && Math.abs(top - restored.current) < 2) {
      return;
    }
    restored.current = null;
    if (top <= 0) {
      anchors.delete(name);
      return;
    }
    for (const el of box.querySelectorAll<HTMLElement>("[data-key]")) {
      const at = offsetIn(box, el);
      if (at + el.offsetHeight / 2 < top) continue;
      anchors.set(name, { key: el.dataset.key ?? "", gap: at - top });
      return;
    }
  }, [anchors, name, ref]);

  /** スクロールが落ち着いたら覚える */
  const rememberSoon = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(remember, 120);
  }, [remember]);

  /** 覚えた品が先頭に来るように合わせる。覚えていなければ false */
  const restore = useCallback(() => {
    const box = ref.current;
    const anchor = anchors.get(name);
    const el =
      anchor && box?.querySelector(`[data-key="${CSS.escape(anchor.key)}"]`);
    if (!box || !anchor || !(el instanceof HTMLElement)) return false;
    box.scrollTop = offsetIn(box, el) - anchor.gap;
    restored.current = box.scrollTop;
    return true;
  }, [anchors, name, ref]);

  // 列の数が変わっても、見ていた品を先頭に保つ
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let width = box.clientWidth;
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      clearTimeout(timer.current);
      restore();
    });
    observer.observe(box);
    return () => {
      observer.disconnect();
      clearTimeout(timer.current);
    };
  }, [restore, ref]);

  return { rememberSoon, restore };
}
