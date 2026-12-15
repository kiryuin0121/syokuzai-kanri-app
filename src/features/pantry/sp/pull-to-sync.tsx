"use client";

import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useTransform,
} from "motion/react";
import { type RefObject, useEffect, useEffectEvent, useState } from "react";
import { cn } from "@/lib/cn";
import { spring } from "@/lib/springs";
import { usePantry } from "../state/provider";

type Phase = "idle" | "pull" | "ready" | "syncing" | "done" | "failed";

const TEXT: Record<Phase, string> = {
  idle: "",
  pull: "引っ張って同期",
  ready: "指を離すと同期します",
  syncing: "同期しています",
  done: "最新の状態です",
  failed: "同期できませんでした",
};

/** 同期中に、一覧を下げておく幅。ここまで引くと同期する */
const HOLD = 56;
const MAX = 96;
/** すぐ終わっても、同期したことが分かるだけの間は見せる */
const SPIN_MS = 700;
const RESULT_MS = 600;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 一覧が先頭にある時に下へ引っ張ると、同期する */
export function usePullToSync(ref: RefObject<HTMLElement | null>) {
  const { outbox } = usePantry();
  const y = useMotionValue(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const refresh = useEffectEvent(() => outbox.refresh());

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let start: { x: number; y: number } | null = null;
    let pulling = false;
    let busy = false;
    let alive = true;

    const settle = (to: number) => animate(y, to, spring(0.4));
    const close = async () => {
      await settle(0);
      if (alive && !busy && !pulling) setPhase("idle");
    };
    const sync = async () => {
      busy = true;
      setPhase("syncing");
      settle(HOLD);
      const [ok] = await Promise.all([refresh(), wait(SPIN_MS)]);
      if (!alive) return;
      setPhase(ok ? "done" : "failed");
      await wait(RESULT_MS);
      busy = false;
      if (alive) void close();
    };

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      pulling = false;
      start =
        !busy && e.touches.length === 1 && box.scrollTop <= 0
          ? { x: t.clientX, y: t.clientY }
          : null;
    };
    const onMove = (e: TouchEvent) => {
      if (!start) return;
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
      const to = Math.min(MAX, Math.max(0, dy * 0.5));
      y.set(to);
      setPhase(to >= HOLD ? "ready" : "pull");
    };
    const onEnd = (e: TouchEvent) => {
      if (!pulling) return;
      pulling = false;
      start = null;
      // 引っ張り始めた所の品を、押したことにしない
      if (e.cancelable) e.preventDefault();
      if (e.type === "touchend" && y.get() >= HOLD) void sync();
      else void close();
    };

    box.addEventListener("touchstart", onStart, { passive: true });
    box.addEventListener("touchmove", onMove, { passive: false });
    box.addEventListener("touchend", onEnd);
    box.addEventListener("touchcancel", onEnd);
    return () => {
      alive = false;
      box.removeEventListener("touchstart", onStart);
      box.removeEventListener("touchmove", onMove);
      box.removeEventListener("touchend", onEnd);
      box.removeEventListener("touchcancel", onEnd);
    };
  }, [ref, y]);

  return { y, phase };
}

/** 下げた一覧の上の空きに出す、回る印と文 */
export function PullStatus({
  y,
  phase,
}: {
  y: MotionValue<number>;
  phase: Phase;
}) {
  const opacity = useTransform(y, [16, 44], [0, 1]);
  const rotate = useTransform(y, [0, HOLD], [0, 300]);
  if (phase === "idle") return null;
  const result = phase === "done" || phase === "failed";
  return (
    <motion.div
      role="status"
      style={{ opacity, height: HOLD }}
      className="absolute inset-x-0 top-0 flex items-center justify-center gap-2.5 text-14 text-ink-2"
    >
      {!result && (
        <motion.span
          aria-hidden
          style={{ rotate }}
          className={cn(
            "size-5 rounded-full border-[2.5px] border-current border-r-transparent",
            phase === "syncing" && "animate-spin",
          )}
        />
      )}
      {TEXT[phase]}
    </motion.div>
  );
}
