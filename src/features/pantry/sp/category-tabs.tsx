"use client";

import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { spring } from "@/lib/springs";

/** 分類のタブ。一覧の位置に合わせて動き、押すとその分類へ移る */
export function CategoryTabs({
  id,
  categories,
  current,
  onSelect,
  tabClassName,
}: {
  id: string;
  categories: string[];
  current: string | undefined;
  onSelect: (category: string) => void;
  tabClassName?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const box = ref.current;
    const on = box?.querySelector<HTMLElement>(
      `[data-tab="${CSS.escape(current ?? "")}"]`,
    );
    if (!box || !on) return;
    const to = Math.max(
      0,
      Math.min(on.offsetLeft - 120, box.scrollWidth - box.clientWidth),
    );
    if (reduced) {
      box.scrollLeft = to;
      return;
    }
    const run = animate(box.scrollLeft, to, {
      ...spring(0.5),
      onUpdate: (v) => {
        box.scrollLeft = v;
      },
    });
    return () => run.stop();
  }, [current, reduced]);

  return (
    <nav
      aria-label="分類"
      className="relative tap-h-11 box-content shrink-0 border-line border-b"
    >
      <div
        ref={ref}
        className="no-scrollbar relative flex tap-h-11 gap-5.5 overflow-x-auto pr-16 pl-4"
      >
        {categories.map((c) => {
          const on = c === current;
          return (
            <motion.button
              key={c}
              type="button"
              data-tab={c}
              aria-current={on || undefined}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              onClick={() => onSelect(c)}
              className={cn(
                "relative h-full shrink-0 whitespace-nowrap text-15 transition-colors duration-200 before:absolute before:-inset-x-2.75 before:inset-y-0 focus-visible:-outline-offset-4",
                on ? "font-bold text-ink" : "text-ink-2",
                tabClassName,
              )}
            >
              {c}
              {on && (
                <motion.span
                  layoutId={`${id}-underline`}
                  transition={spring(0.36, 0.1)}
                  className="absolute inset-x-0 bottom-0 h-[3px] bg-ink"
                />
              )}
            </motion.button>
          );
        })}
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-linear-to-l from-white to-white/0" />
    </nav>
  );
}
