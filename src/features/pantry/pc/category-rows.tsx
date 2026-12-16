"use client";

import { AnimatePresence, motion } from "motion/react";
import { inParens, Roll } from "@/components/ui/roll";
import { cn } from "@/lib/cn";
import { EXIT, SPRING, spring } from "@/lib/springs";

/** 左の欄の、分類と数 */
export function CategoryRows({
  id,
  duo,
  heads,
  rows,
  red,
  current,
  onSelect,
}: {
  id: string;
  duo: boolean;
  heads: [string, string];
  /** faded は、いまの表示に品がない分類 */
  rows: { category: string; count: number; faded: boolean }[];
  red?: boolean;
  current: string | undefined;
  onSelect: (category: string) => void;
}) {
  return (
    <>
      <div className="flex justify-between px-2 pb-2 font-bold text-13 text-ink-2">
        <span>{heads[0]}</span>
        <span>{heads[1]}</span>
      </div>
      <ul className="relative">
        <AnimatePresence initial={false} mode="popLayout">
          {rows.map(({ category, count, faded }) => {
            const on = category === current;
            return (
              <motion.li
                key={category}
                layout="position"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: faded ? 0.4 : 1, x: 0 }}
                exit={{ opacity: 0, transition: EXIT }}
                transition={SPRING.move}
                className="relative w-full"
              >
                {on && (
                  <motion.span
                    layoutId={`${id}-current`}
                    transition={spring(0.34, 0.08)}
                    className="absolute inset-0 rounded-input bg-side-active"
                  />
                )}
                <button
                  type="button"
                  disabled={faded}
                  aria-current={on || undefined}
                  onClick={() => onSelect(category)}
                  className={cn(
                    "relative flex w-full items-center justify-between whitespace-nowrap rounded-input px-2 text-left",
                    duo ? "tap-h-11 text-14" : "h-9 text-15",
                    on ? "font-bold" : "enabled:hover:bg-[#f0f0f0]",
                  )}
                >
                  {category}
                  {count > 0 && (
                    <Roll
                      value={count}
                      format={red ? inParens : undefined}
                      className={
                        red
                          ? "font-bold text-red"
                          : "font-normal text-13 text-ink-2"
                      }
                    />
                  )}
                </button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </>
  );
}
