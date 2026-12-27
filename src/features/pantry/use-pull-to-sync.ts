"use client";

import { type RefObject, useEffect, useEffectEvent } from "react";
import { type ListSync, SYNC_HOLD } from "./components/list-sync";

const MAX = 96;

/** 一覧が先頭にある時に下へ引っ張ると、同期する */
export function usePullToSync(
  ref: RefObject<HTMLElement | null>,
  list: ListSync,
) {
  const isBusy = useEffectEvent(() => list.busy.current);
  const pullTo = useEffectEvent((to: number) => {
    list.y.set(to);
    list.setPhase(to >= SYNC_HOLD ? "ready" : "pull");
  });
  const release = useEffectEvent((cancelled: boolean) => {
    if (!cancelled && list.y.get() >= SYNC_HOLD) void list.sync();
    else void list.close();
  });

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let start: { x: number; y: number } | null = null;
    let pulling = false;

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      pulling = false;
      start =
        !isBusy() && e.touches.length === 1 && box.scrollTop <= 0
          ? { x: t.clientX, y: t.clientY }
          : null;
    };
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: 指の1つの動きの判定なので、分けると順番を追えない
    const onMove = (e: TouchEvent) => {
      if (!start) return;
      // 長押しの連続選択の間は、引っ張らない
      if (box.dataset.selecting) {
        start = null;
        return;
      }
      const t = e.touches[0];
      const dx = Math.abs(t.clientX - start.x);
      const dy = t.clientY - start.y;
      if (!pulling) {
        // 上への送りと、左右のスワイプは、ほかの操作に任せる
        if (dy < -3 || (Math.hypot(dx, dy) >= 10 && dx >= dy)) {
          start = null;
          return;
        }
        // はじめの動きを止めておかないと、iOS が一覧ごと弾ませてしまう
        if (dy > 3 && e.cancelable) e.preventDefault();
        if (dy < 10) return;
        pulling = true;
        start.y = t.clientY;
        return;
      }
      if (e.cancelable) e.preventDefault();
      pullTo(Math.min(MAX, Math.max(0, dy * 0.5)));
    };
    const onEnd = (e: TouchEvent) => {
      if (!pulling) return;
      pulling = false;
      start = null;
      // 引っ張り始めた所の品を、押したことにしない
      if (e.cancelable) e.preventDefault();
      release(e.type !== "touchend");
    };

    box.addEventListener("touchstart", onStart, { passive: true });
    box.addEventListener("touchmove", onMove, { passive: false });
    box.addEventListener("touchend", onEnd);
    box.addEventListener("touchcancel", onEnd);
    return () => {
      box.removeEventListener("touchstart", onStart);
      box.removeEventListener("touchmove", onMove);
      box.removeEventListener("touchend", onEnd);
      box.removeEventListener("touchcancel", onEnd);
    };
  }, [ref]);
}
