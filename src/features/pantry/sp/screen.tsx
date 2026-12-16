"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { BackIcon, CloseIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { SPRING, spring } from "@/lib/springs";

/** 後ろに回った時の動き。cover は縮み、push は左へずれる */
export type Behind = "cover" | "push" | null;

const POSE = {
  front: { x: "0%", scale: 1, borderRadius: 0 },
  cover: { x: "0%", scale: 0.92, borderRadius: 28 },
  push: { x: "-30%", scale: 1, borderRadius: 0 },
} as const;
const DIM = { front: 0, cover: 0.28, push: 0.1 } as const;

/** 後ろに回る画面の、縮む・ずれる・暗くなるをまとめる */
export function Backdrop({
  behind,
  children,
}: {
  behind: Behind;
  children: ReactNode;
}) {
  const pose = behind ?? "front";
  return (
    <motion.div
      // 縮む・ずれる間に一覧が変わっても、品の位置を正しく測れるようにする
      layoutRoot
      className="absolute inset-0 overflow-hidden bg-white"
      initial={false}
      animate={POSE[pose]}
      transition={SPRING.push}
      inert={behind !== null}
    >
      {children}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-30 bg-[#000]"
        initial={false}
        animate={{ opacity: DIM[pose] }}
        transition={SPRING.push}
      />
    </motion.div>
  );
}

/** 全画面で重なる画面。cover は下から、push は右から入る。AnimatePresence の中に置く */
export function Screen({
  from,
  behind = null,
  label,
  children,
}: {
  from: "cover" | "push";
  behind?: Behind;
  label: string;
  children: ReactNode;
}) {
  const away = from === "cover" ? { y: "100%" } : { x: "100%" };
  const rest = from === "cover" ? { y: "0%" } : { x: "0%" };
  return (
    <motion.div
      layoutRoot
      role="dialog"
      aria-label={label}
      className={cn(
        "absolute inset-0 z-20",
        from === "push" && "shadow-[-8px_0_24px_rgb(0_0_0/0.12)]",
      )}
      initial={away}
      animate={{
        ...rest,
        transition: from === "cover" ? SPRING.cover : SPRING.push,
      }}
      exit={{
        ...away,
        transition: from === "cover" ? spring(0.5) : SPRING.push,
      }}
    >
      <Backdrop behind={behind}>{children}</Backdrop>
    </motion.div>
  );
}

/** 下の階層の画面の、上の帯 */
export function ScreenHeader({
  title,
  back,
  close,
  onBack,
  className,
}: {
  title: string;
  back: string;
  close?: boolean;
  onBack: () => void;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "relative shrink-0 border-line border-b pt-[env(safe-area-inset-top)]",
        className,
      )}
    >
      <div className="relative flex h-[max(3.25rem,50px)] items-center justify-center">
        <button
          type="button"
          onClick={onBack}
          className="absolute inset-y-0 left-1.5 flex items-center gap-1.5 px-2.5 text-15"
        >
          {close ? <CloseIcon /> : <BackIcon />}
          {back}
        </button>
        <h1 className="font-bold text-17">{title}</h1>
      </div>
    </header>
  );
}
