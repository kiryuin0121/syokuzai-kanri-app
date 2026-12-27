"use client";

import { animate } from "motion/react";
import { type ReactNode, useEffect, useEffectEvent, useRef } from "react";
import { spring } from "@/lib/springs";
import type { CategoryScroll } from "../scroll/use-category-scroll";

/** 画面の左端は、ブラウザの「戻る」のスワイプに譲る */
const EDGE = 20;

/**
 * 左右のスワイプで、前後の分類へ移る。
 * 一覧は縦に長い1枚なので、隣の分類まで送った写しを横に並べ、指に付いて動かす。
 * 離した後に本物の一覧をその位置へ移し、写しを外す。
 */
export function CategoryPager({
  scroll,
  children,
}: {
  scroll: CategoryScroll;
  children: ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const pages = useRef<HTMLDivElement>(null);

  const neighbor = useEffectEvent((side: 1 | -1) => {
    const { categories, current } = scroll;
    return categories[categories.indexOf(current ?? "") + side];
  });
  const topOf = useEffectEvent((c: string) => scroll.topOf(c));
  const show = useEffectEvent((c: string) => scroll.show(c));
  const getBox = useEffectEvent(() => scroll.ref.current);

  useEffect(() => {
    const el = track.current;
    const host = pages.current;
    if (!el || !host) return;

    let start: { x: number; y: number; at: number } | null = null;
    let axis: "x" | "y" | null = null;
    let dx = 0;
    let finish: (() => void) | null = null;
    let names: Partial<Record<1 | -1, string>> = {};

    const move = (x: number) => {
      el.style.transform = x ? `translate3d(${x}px,0,0)` : "";
    };
    const clear = () => {
      host.replaceChildren();
      names = {};
      move(0);
    };

    /** 隣の分類を見せた、一覧の写しを置く */
    const place = (side: 1 | -1) => {
      if (names[side]) return true;
      const box = getBox();
      const name = neighbor(side);
      const top = name ? topOf(name) : null;
      if (!box || !name || top === null) return false;
      const copy = box.cloneNode(true) as HTMLElement;
      copy.inert = true;
      copy.setAttribute("aria-hidden", "true");
      copy.style.position = "absolute";
      copy.style.inset = "0";
      copy.style.transform = `translateX(${side * 100}%)`;
      host.append(copy);
      copy.scrollTop = top;
      names[side] = name;
      return true;
    };

    const onStart = (e: TouchEvent) => {
      finish?.();
      const t = e.touches[0];
      start =
        e.touches.length === 1 && t.clientX > EDGE
          ? { x: t.clientX, y: t.clientY, at: e.timeStamp }
          : null;
      axis = null;
      dx = 0;
    };

    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: 指の1つの動きの判定なので、分けると順番を追えない
    const onMove = (e: TouchEvent) => {
      if (!start || e.touches.length > 1) return;
      // 長押しの連続選択の間は、ページを動かさない
      if (getBox()?.dataset.selecting) {
        start = null;
        return;
      }
      const t = e.touches[0];
      const x = t.clientX - start.x;
      const y = t.clientY - start.y;
      if (!axis) {
        if (Math.hypot(x, y) < 10) return;
        axis = Math.abs(x) > Math.abs(y) * 1.2 ? "x" : "y";
        // 動き始めの遊びの分だけ、起点をずらす
        if (axis === "x") start.x = t.clientX;
      }
      if (axis !== "x") return;
      if (e.cancelable) e.preventDefault();
      dx = t.clientX - start.x;
      if (dx && !place(dx < 0 ? 1 : -1)) dx *= 0.25;
      move(dx);
    };

    const onEnd = (e: TouchEvent) => {
      if (!start || axis !== "x") return;
      // 払い始めた所の品を、押したことにしない
      if (e.cancelable) e.preventDefault();
      const speed = dx / Math.max(1, e.timeStamp - start.at);
      start = null;
      const side = dx < 0 ? 1 : -1;
      const name = names[side];
      const width = el.clientWidth;
      const go =
        name !== undefined &&
        e.type === "touchend" &&
        (Math.abs(dx) > width * 0.3 ||
          (Math.abs(speed) > 0.3 && Math.abs(dx) > 24));
      const done = () => {
        finish = null;
        run.stop();
        if (go) show(name);
        clear();
      };
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const run = animate(dx, go ? -side * width : 0, {
        ...(reduced ? { duration: 0 } : spring(0.36)),
        velocity: speed * 1000,
        restDelta: 1,
        restSpeed: 30,
        onUpdate: move,
        onComplete: () => finish?.(),
      });
      finish = done;
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
      finish = null;
      clear();
    };
  }, []);

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <div ref={track} className="absolute inset-0 flex flex-col">
        {children}
        <div ref={pages} className="pointer-events-none absolute inset-0" />
      </div>
    </div>
  );
}
