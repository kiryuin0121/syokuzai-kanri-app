"use client";

import { animate, useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { spring } from "@/lib/springs";

const rem = () =>
  Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

/**
 * 一覧の位置と「今いる分類」をつなぐ。分類を選ぶと、その先頭まで滑らかに動く。
 * tail を渡すと、最後の分類も画面の一番上まで来るように、下の余白の大きさを --tail に入れる。
 */
export function useCategoryScroll(
  categories: string[],
  { tail = false }: { tail?: boolean } = {},
) {
  const ref = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<string | undefined>(categories[0]);
  const moving = useRef<ReturnType<typeof animate> | null>(null);
  const reduced = useReducedMotion();

  const key = categories.join("\n");

  /** 今の分類の見出し。消えていく途中のものは数えない */
  const sections = useCallback(() => {
    const names = key.split("\n");
    const all =
      ref.current?.querySelectorAll<HTMLElement>("[data-category]") ?? [];
    return [...all].filter((s) => names.includes(s.dataset.category ?? ""));
  }, [key]);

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

  /** 分類の先頭を見せる時の、スクロールの位置 */
  const topOf = useCallback(
    (category: string) => {
      const box = ref.current;
      const list = sections();
      const el = list.find((s) => s.dataset.category === category);
      if (!box || !el) return null;
      if (el === list[0]) return 0;
      const end = box.scrollHeight - box.clientHeight;
      return Math.min(offset(el) - rem() / 2, end);
    },
    [sections, offset],
  );

  const read = useCallback(() => {
    const box = ref.current;
    if (!box || moving.current) return;
    const list = sections();
    let found = list[0]?.dataset.category;
    for (const s of list) {
      if (offset(s) - box.scrollTop < box.clientHeight * 0.18) {
        found = s.dataset.category;
      }
    }
    setCurrent(found);
  }, [sections, offset]);

  useEffect(read, [read]);

  // はじめに見せる位置を決める前に、余白を入れておく
  useLayoutEffect(() => {
    const box = ref.current;
    const content = box?.firstElementChild;
    if (!tail || !box || !content) return;
    const measure = () => {
      const list = sections();
      const last = list.at(-1);
      const size =
        last && list.length > 1
          ? box.clientHeight - last.offsetHeight - rem() / 2
          : 0;
      box.style.setProperty("--tail", `${Math.max(0, Math.ceil(size))}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(content);
    return () => observer.disconnect();
  }, [tail, sections]);

  const stop = useCallback(() => {
    moving.current?.stop();
    moving.current = null;
  }, []);

  const jump = useCallback(
    (category: string) => {
      const box = ref.current;
      const top = topOf(category);
      if (!box || top === null) return;
      stop();
      setCurrent(category);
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
    [topOf, stop, reduced],
  );

  /** 動かさずに、その分類の先頭を見せる */
  const show = useCallback(
    (category: string) => {
      const box = ref.current;
      const top = topOf(category);
      if (!box || top === null) return;
      stop();
      box.scrollTop = top;
      setCurrent(category);
    },
    [topOf, stop],
  );

  /** 動かさずに、その小分類（placeKey の値）を見せる。なければ、その分類の先頭を見せる */
  const showPlace = useCallback(
    (place: string) => {
      const box = ref.current;
      const [category] = place.split("\n");
      const groups =
        sections()
          .find((s) => s.dataset.category === category)
          ?.querySelectorAll<HTMLElement>("[data-place]") ?? [];
      const at = [...groups].findIndex((g) => g.dataset.place === place);
      if (!box || at <= 0) return show(category);
      stop();
      box.scrollTop = offset(groups[at]);
      setCurrent(category);
    },
    [sections, offset, show, stop],
  );

  const toTop = useCallback(() => {
    stop();
    if (ref.current) ref.current.scrollTop = 0;
  }, [stop]);

  return {
    ref,
    categories,
    current: current && categories.includes(current) ? current : categories[0],
    jump,
    show,
    showPlace,
    topOf,
    toTop,
    /** スクロールする箱に渡す。指やホイールが入ったら、自動の移動をやめる */
    scroller: { ref, onScroll: read, onWheel: stop, onTouchStart: stop },
  };
}

export type CategoryScroll = ReturnType<typeof useCategoryScroll>;
