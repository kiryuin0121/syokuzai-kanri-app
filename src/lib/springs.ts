import type { Transition } from "motion/react";

/** SwiftUI の spring(duration:bounce:) と同じ動きになる、ばねの値を返す */
export const spring = (duration: number, bounce = 0) =>
  ({
    type: "spring",
    stiffness: ((2 * Math.PI) / duration) ** 2,
    damping: (4 * Math.PI * (1 - bounce)) / duration,
    mass: 1,
  }) satisfies Transition;

/** 実装指示書 6.10 の値 */
export const SPRING = {
  /** 品が新しい位置へ滑る */
  move: spring(0.5),
  /** 品や数が現れる */
  enter: spring(0.4, 0.15),
  /** 札や ✓ が現れる */
  pop: spring(0.45, 0.35),
  segment: spring(0.38, 0.08),
  sheet: spring(0.48, 0.04),
  sheetOut: spring(0.38),
  push: spring(0.52),
  cover: spring(0.56, 0.02),
  panel: spring(0.42),
  dialog: spring(0.38, 0.1),
  toast: spring(0.46, 0.22),
  press: spring(0.35, 0.35),
} as const;

export const EXIT = { duration: 0.22, ease: "easeOut" } as const;
