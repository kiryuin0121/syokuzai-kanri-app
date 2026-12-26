"use client";

import { type RefObject, useLayoutEffect } from "react";
import { rem, sectionsIn } from "./position";

/** 最後の分類も画面の一番上まで来るように、下の余白の大きさを --tail に入れる */
export function useTail(
  ref: RefObject<HTMLElement | null>,
  /** 分類の名前を改行でつないだもの */
  names: string,
  enabled: boolean,
) {
  // はじめに見せる位置を決める前に、余白を入れておく
  useLayoutEffect(() => {
    const box = ref.current;
    const content = box?.firstElementChild;
    if (!enabled || !box || !content) return;
    const measure = () => {
      const list = sectionsIn(box, names.split("\n"));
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
  }, [enabled, names, ref]);
}
