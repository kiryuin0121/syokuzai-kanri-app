"use client";

import { animate, useMotionTemplate, useMotionValue } from "motion/react";
import * as m from "motion/react-client";
import { useLayoutEffect, useRef } from "react";
import { inParens, Roll } from "@/components/ui/roll";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/springs";
import type { View } from "../state/ui";

/**
 * すべて ｜ 買うもの ｜ 期限 の切り替え。
 * 白黒を反転した同じ並びを上に重ね、見せる範囲を滑らせる。文字の色も、黒い地の縁に沿って変わる。
 */
export function ViewSwitch({
  value,
  buy,
  due,
  onChange,
}: {
  value: View;
  buy: number;
  due: number;
  onChange: (view: View) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const left = useMotionValue(0);
  const right = useMotionValue(0);
  const ready = useRef(false);
  const clipPath = useMotionTemplate`inset(0 ${right}px 0 ${left}px)`;

  // biome-ignore lint/correctness/useExhaustiveDependencies: 数の桁が変わると、項目の幅も変わる
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const place = (move: boolean) => {
      const on = el.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!on) return;
      const l = on.offsetLeft;
      const r = el.clientWidth - l - on.offsetWidth;
      if (move) {
        animate(left, l, SPRING.segment);
        animate(right, r, SPRING.segment);
      } else {
        left.jump(l);
        right.jump(r);
      }
    };
    place(ready.current);
    let first = true;
    const observer = new ResizeObserver(() => {
      if (!first) place(false);
      first = false;
      ready.current = true;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [value, buy, due, left, right]);

  const cells: { view: View; label: string; count?: number; red?: boolean }[] =
    [
      { view: "all", label: "すべて" },
      { view: "buy", label: "買うもの", count: buy, red: true },
      { view: "due", label: "期限", count: due },
    ];
  const cell =
    "flex h-full flex-1 items-center justify-center gap-1.25 whitespace-nowrap px-3 text-15";
  const content = (c: (typeof cells)[number], inverted: boolean) => (
    <>
      {c.label}
      {c.count !== undefined && (
        <Roll
          value={c.count}
          format={inParens}
          className={cn(c.red && "font-bold", c.red && !inverted && "text-red")}
        />
      )}
    </>
  );

  return (
    <div
      role="group"
      aria-label="表示の切り替え"
      className="tap-h-11 pc:h-10 rounded-option border-[1.5px] border-control bg-white"
    >
      <div
        ref={box}
        className="relative h-full overflow-hidden rounded-[0.53125rem]"
      >
        <div className="flex h-full">
          {cells.map((c, n) => (
            <button
              key={c.view}
              type="button"
              aria-pressed={value === c.view}
              aria-label={
                c.count === undefined ? undefined : `${c.label}(${c.count})`
              }
              onClick={() => onChange(c.view)}
              className={cn(
                cell,
                n > 0 && "border-control border-l-[1.5px]",
                "hover:bg-side focus-visible:-outline-offset-4",
              )}
            >
              {content(c, false)}
            </button>
          ))}
        </div>
        <m.div
          aria-hidden
          style={{ clipPath }}
          className="pointer-events-none absolute inset-0 flex bg-ink text-white"
        >
          {cells.map((c, n) => (
            <span
              key={c.view}
              className={cn(
                cell,
                "font-bold",
                n > 0 && "border-transparent border-l-[1.5px]",
              )}
            >
              {content(c, true)}
            </span>
          ))}
        </m.div>
      </div>
    </div>
  );
}
