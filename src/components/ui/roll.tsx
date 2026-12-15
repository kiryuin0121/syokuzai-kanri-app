"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/springs";

/** 数の入れ替わり。増える時は下から、減る時は上から新しい数が入る */
export function Roll({
  value,
  className,
  format = String,
}: {
  value: number;
  className?: string;
  format?: (n: number) => string;
}) {
  const [last, setLast] = useState({ value, up: true });
  if (last.value !== value) setLast({ value, up: value > last.value });
  const d = last.up ? 1 : -1;
  return (
    <span className={cn("relative inline-block whitespace-nowrap", className)}>
      <AnimatePresence initial={false} mode="popLayout" custom={d}>
        <motion.span
          key={value}
          custom={d}
          className="inline-block"
          variants={{
            from: (dir: number) => ({ y: 9 * dir, opacity: 0 }),
            to: { y: 0, opacity: 1, transition: SPRING.enter },
            gone: (dir: number) => ({
              y: -9 * dir,
              opacity: 0,
              transition: { duration: 0.18 },
            }),
          }}
          initial="from"
          animate="to"
          exit="gone"
        >
          {format(value)}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export const inParens = (n: number) => `(${n})`;
