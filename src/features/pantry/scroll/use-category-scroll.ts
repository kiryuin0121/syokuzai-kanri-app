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
import { categoryAt, topOfCategory, topOfPlace } from "./position";
import { useScrollMemory } from "./use-scroll-memory";
import { useTail } from "./use-tail";

/**
 * 一覧の位置と「今いる分類」をつなぐ。分類を選ぶと、その先頭まで滑らかに動く。
 * tail を渡すと、最後の分類も画面の一番上まで来るように、下に余白を入れる
 */
export function useCategoryScroll(
  /** 配置が変わった時に、見ていた位置を引き継ぐための名前 */
  name: "home" | "add",
  categories: string[],
  { tail = false }: { tail?: boolean } = {},
) {
  const ref = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<string | undefined>(categories[0]);
  const moving = useRef<ReturnType<typeof animate> | null>(null);
  const reduced = useReducedMotion();
  const names = categories.join("\n");
  const { rememberSoon, restore } = useScrollMemory(name, ref);
  useTail(ref, names, tail);

  const topOf = useCallback(
    (category: string) =>
      ref.current && topOfCategory(ref.current, names.split("\n"), category),
    [names],
  );

  const read = useCallback(() => {
    if (!ref.current || moving.current) return;
    setCurrent(categoryAt(ref.current, names.split("\n")));
  }, [names]);
  useEffect(read, [read]);

  const onScroll = useCallback(() => {
    read();
    rememberSoon();
  }, [read, rememberSoon]);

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
      const top = box && topOfPlace(box, names.split("\n"), place);
      if (!box || top === null) return show(category);
      stop();
      box.scrollTop = top;
      setCurrent(category);
    },
    [names, show, stop],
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
    restore,
    /** スクロールする箱に渡す。指やホイールが入ったら、自動の移動をやめる */
    scroller: { ref, onScroll, onWheel: stop, onTouchStart: stop },
  };
}

export type CategoryScroll = ReturnType<typeof useCategoryScroll>;

/**
 * はじめに見せる位置を決める。配置が変わって現れた時は、見ていた位置を引き継ぐ。
 * それより後に語を変えた時と、開き直した時は、place か先頭から見せる
 */
export function useStartPosition(
  { restore, showPlace, toTop }: CategoryScroll,
  {
    word,
    place,
    opened,
  }: {
    word: string;
    place?: string;
    /** 開くたびに変わる値 */
    opened?: string;
  },
) {
  /** 前に位置を決めた時の値。同じ値でもう1度動いても、結果が変わらないようにする */
  const last = useRef<string | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 開いた時と、語を変えた時だけ動かす
  useLayoutEffect(() => {
    const now = `${opened}\n${word}`;
    const changed = last.current !== null && last.current !== now;
    last.current = now;
    if (!changed && restore()) return;
    if (place && !word) showPlace(place);
    else toTop();
  }, [word, opened]);
}
