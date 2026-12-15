"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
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

/** 同期中に、一覧を下げておく幅 */
export const SYNC_HOLD = 56;
/** すぐ終わっても、同期したことが分かるだけの間は見せる */
const SPIN_MS = 700;
const RESULT_MS = 600;
/** 同期せずに結果だけを伝える時は、読めるだけの間を足す */
const TELL_MS = 1200;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 一覧を下げて、空いた所で同期の様子を見せる。y は一覧の位置 */
export function useListSync() {
  const { outbox } = usePantry();
  const y = useMotionValue(0);
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const busy = useRef(false);
  const alive = useRef(true);
  /** 結果を見せておく時刻 */
  const until = useRef(0);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  /** 一覧を、その位置まで滑らかに動かす */
  const moveTo = (to: number) =>
    animate(y, to, reduced ? { duration: 0 } : spring(0.4));

  /** 一覧を元の位置に戻す */
  const close = async () => {
    await moveTo(0);
    if (alive.current && !busy.current && y.get() < 1) setPhase("idle");
  };

  /** 結果を見せる時間を延ばす */
  const keep = (ms = RESULT_MS) => {
    until.current = Math.max(until.current, Date.now() + ms);
  };

  /** 結果をすぐにしまう */
  const dismiss = () => {
    until.current = 0;
  };

  const show = async (result: "done" | "failed", ms: number) => {
    setPhase(result);
    moveTo(SYNC_HOLD);
    until.current = 0;
    keep(ms);
    while (alive.current && Date.now() < until.current) await wait(50);
    busy.current = false;
    if (alive.current) void close();
  };

  /** 同期せずに、最新の状態であることだけを伝える */
  const tell = async () => {
    if (busy.current) return;
    busy.current = true;
    await show("done", TELL_MS);
  };

  const sync = async () => {
    if (busy.current) return;
    busy.current = true;
    setPhase("syncing");
    moveTo(SYNC_HOLD);
    const [ok] = await Promise.all([outbox.refresh(), wait(SPIN_MS)]);
    if (alive.current) await show(ok ? "done" : "failed", RESULT_MS);
  };

  return {
    y,
    phase,
    setPhase,
    busy,
    isFresh: outbox.isFresh,
    moveTo,
    keep,
    dismiss,
    tell,
    sync,
    close,
  };
}

export type ListSync = ReturnType<typeof useListSync>;

/** 下げた一覧の上の空きに出す、回る印と文 */
export function SyncStatus({
  sync: { y, phase },
  pullText = TEXT.pull,
}: {
  sync: ListSync;
  /** 同期が始まる前の文 */
  pullText?: string;
}) {
  const opacity = useTransform(y, [16, 44], [0, 1]);
  const rotate = useTransform(y, [0, SYNC_HOLD], [0, 300]);
  if (phase === "idle") return null;
  const result = phase === "done" || phase === "failed";
  return (
    <motion.div
      role="status"
      style={{ opacity, height: SYNC_HOLD }}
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
      {phase === "pull" ? pullText : TEXT[phase]}
    </motion.div>
  );
}
