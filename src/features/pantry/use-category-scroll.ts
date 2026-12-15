"use client";

import { animate, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { spring } from "@/lib/springs";

/** 一覧の位置と「今いる分類」をつなぐ。分類を選ぶと、その先頭まで滑らかに動く */
export function useCategoryScroll(categories: string[]) {
  const ref = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<string | undefined>(categories[0]);
  const moving = useRef<ReturnType<typeof animate> | null>(null);
  const reduced = useReducedMotion();

  const sections = useCallback(
    () => [
      ...(ref.current?.querySelectorAll<HTMLElement>("[data-category]") ?? []),
    ],
    [],
  );

  const offset = useCallback((el: HTMLElement) => {
    // 並びが動いている途中でも、落ち着いた後の位置が分かるように offsetTop で測る
    let top = 0;
    for (
      let e: Element | null = el;
      e instanceof HTMLElement && e !== ref.current;
      e = e.offsetParent
    ) {
      top += e.offsetTop;
    }
    return top;
  }, []);

  const key = categories.join("\n");
  const read = useCallback(() => {
    const box = ref.current;
    if (!box || moving.current) return;
    const names = key.split("\n");
    // 消えていく途中の分類は数えない
    const list = sections().filter((s) =>
      names.includes(s.dataset.category ?? ""),
    );
    let found = list[0]?.dataset.category;
    for (const s of list) {
      if (offset(s) - box.scrollTop < 120) found = s.dataset.category;
    }
    setCurrent(found);
  }, [sections, offset, key]);

  useEffect(read, [read]);

  const stop = useCallback(() => {
    moving.current?.stop();
    moving.current = null;
  }, []);

  const jump = useCallback(
    (category: string) => {
      const box = ref.current;
      const list = sections();
      const el = list.find((s) => s.dataset.category === category);
      if (!box || !el) return;
      stop();
      setCurrent(category);
      const top =
        el === list[0]
          ? 0
          : Math.min(offset(el) - 8, box.scrollHeight - box.clientHeight);
      if (reduced) {
        box.scrollTop = top;
        return;
      }
      const run = animate(box.scrollTop, top, {
        ...spring(0.6),
        onUpdate: (v) => {
          box.scrollTop = v;
        },
        onComplete: () => {
          if (moving.current === run) moving.current = null;
        },
      });
      moving.current = run;
    },
    [sections, offset, stop, reduced],
  );

  const toTop = useCallback(() => {
    stop();
    if (ref.current) ref.current.scrollTop = 0;
  }, [stop]);

  return {
    current: current && categories.includes(current) ? current : categories[0],
    jump,
    toTop,
    /** スクロールする箱に渡す。指やホイールが入ったら、自動の移動をやめる */
    scroller: { ref, onScroll: read, onWheel: stop, onTouchStart: stop },
  };
}
