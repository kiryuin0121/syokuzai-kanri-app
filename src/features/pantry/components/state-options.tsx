"use client";

import { AnimatePresence, motion } from "motion/react";
import { CheckIcon, CrossMark } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/springs";
import { type ItemState, STATE_LABEL, STATES } from "../schema";
import { FoodImage } from "./food-image";

/** 状態の選択肢。量を絵の数で表す。food を渡さない時は、絵の代わりに灰の四角を置く */
export function StateOptions({
  value,
  onChange,
  food,
  label,
}: {
  value: ItemState | null;
  onChange: (state: ItemState) => void;
  food?: { icon: string | null; name: string };
  label: string;
}) {
  const { icon, name } = food ?? { icon: null, name: "" };
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2">
      {STATES.map((state, index) => {
        const on = value === state;
        return (
          <motion.button
            key={state}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || (value === null && index === 0) ? 0 : -1}
            onClick={() => onChange(state)}
            onKeyDown={(e) => {
              const step =
                { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
                  e.key
                ] ?? 0;
              if (!step) return;
              e.preventDefault();
              const next = (index + step + STATES.length) % STATES.length;
              onChange(STATES[next]);
              const el = e.currentTarget.parentElement?.children[next];
              if (el instanceof HTMLElement) el.focus();
            }}
            whileTap={{ scale: 0.95 }}
            transition={SPRING.press}
            className={cn(
              "relative h-[120px] flex-1 select-none rounded-option bg-white pt-5 text-center outline-[1.5px] -outline-offset-[1.5px] transition-[outline-color,outline-width,outline-offset] duration-200",
              on
                ? "outline-[3px] -outline-offset-[3px] outline-ink"
                : "outline-option hover:outline-control",
            )}
          >
            <span className="flex h-[52px] items-center justify-center">
              {Array.from({ length: state === "aru" ? 3 : 1 }, (_, n) => (
                <motion.span
                  // biome-ignore lint/suspicious/noArrayIndexKey: 同じ絵を並べるだけで、並びは変わらない
                  key={n}
                  className={cn(
                    "relative block",
                    n > 0 && "-ml-[15px]",
                    icon === null && "rounded-tile ring-2 ring-white",
                  )}
                  style={{ zIndex: 3 - n }}
                  animate={on ? { y: [0, -7, 0] } : { y: 0 }}
                  transition={{ duration: 0.36, delay: n * 0.05 }}
                >
                  <FoodImage icon={icon} name={name} size={32} />
                  {state === "nai" && (
                    <CrossMark className="absolute -inset-1 size-10" />
                  )}
                </motion.span>
              ))}
            </span>
            <span className="mt-3 block font-bold text-[15px]">
              {STATE_LABEL[state]}
            </span>
            <AnimatePresence initial={false}>
              {on && (
                <motion.span
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{
                    scale: 0.4,
                    opacity: 0,
                    transition: { duration: 0.15 },
                  }}
                  transition={SPRING.pop}
                  className="absolute top-[5px] left-[5px] z-4"
                >
                  <CheckIcon />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}
