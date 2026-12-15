"use client";

import { type RefObject, useEffect, useEffectEvent } from "react";

const HOLD_MS = 320;
const SLOP = 10;

type Point = { x: number; y: number };

/**
 * なぞって続けて選ぶ。SP は長押ししてから指を滑らせ、PC は長押しするか、Shift を押しながらドラッグする。
 * 最初に触れた品を選ぶなら「選ぶ」、外すなら「外す」を、なぞった品すべてに当てる。
 */
export function useDragSelect(
  ref: RefObject<HTMLElement | null>,
  selected: string[],
  toggle: (key: string) => void,
  enabled = true,
) {
  const isOn = useEffectEvent((key: string) => selected.includes(key));
  const press = useEffectEvent((key: string) => toggle(key));

  useEffect(() => {
    const box = ref.current;
    if (!enabled || !box) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let origin: Point | null = null;
    let last: Point | null = null;
    let want: boolean | null = null;
    let seen = new Set<string>();
    let active = false;
    let frame = 0;

    const keyAt = ({ x, y }: Point) => {
      const hit = document.elementFromPoint(x, y)?.closest("[data-key]");
      return hit instanceof HTMLElement && box.contains(hit)
        ? hit.dataset.key
        : undefined;
    };
    const visit = (p: Point) => {
      const key = keyAt(p);
      if (!key || seen.has(key)) return;
      seen.add(key);
      want ??= !isOn(key);
      if (isOn(key) !== want) press(key);
    };
    /** 速く動かしても飛ばさないよう、前の位置との間も調べる */
    const paint = (to: Point) => {
      const from = last ?? to;
      const n = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 16) || 1;
      for (let i = 1; i <= n; i++) {
        visit({
          x: from.x + ((to.x - from.x) * i) / n,
          y: from.y + ((to.y - from.y) * i) / n,
        });
      }
      last = to;
    };
    /** 上下の端に置いている間は、一覧を送りながら選び続ける */
    const autoScroll = () => {
      if (!active) return;
      if (last) {
        const { top, bottom } = box.getBoundingClientRect();
        const zone = 56;
        const over =
          last.y < top + zone
            ? last.y - top - zone
            : last.y > bottom - zone
              ? last.y - bottom + zone
              : 0;
        if (over) {
          box.scrollTop += Math.max(-1, Math.min(1, over / zone)) * 10;
          visit(last);
        }
      }
      frame = requestAnimationFrame(autoScroll);
    };
    const begin = (p: Point) => {
      active = true;
      want = null;
      seen = new Set();
      last = p;
      box.dataset.selecting = "true";
      visit(p);
      frame = requestAnimationFrame(autoScroll);
    };
    const end = () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      origin = null;
      last = null;
      active = false;
      delete box.dataset.selecting;
    };

    const touchPoint = (e: TouchEvent): Point => ({
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    });
    const onTouchStart = (e: TouchEvent) => {
      end();
      if (e.touches.length !== 1) return;
      const p = touchPoint(e);
      if (!keyAt(p)) return;
      origin = p;
      timer = setTimeout(() => {
        navigator.vibrate?.(10);
        begin(p);
      }, HOLD_MS);
    };
    const onTouchMove = (e: TouchEvent) => {
      const p = touchPoint(e);
      if (active) {
        if (e.cancelable) e.preventDefault();
        paint(p);
      } else if (origin && Math.hypot(p.x - origin.x, p.y - origin.y) > SLOP) {
        clearTimeout(timer);
        origin = null;
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      // 長押しで選んだ食材が、離した時の「押した」で元に戻らないようにする
      if (active && e.cancelable) e.preventDefault();
      end();
    };
    const onContextMenu = (e: Event) => {
      if (origin) e.preventDefault();
    };

    const onMouseMove = (e: MouseEvent) => {
      const p = { x: e.clientX, y: e.clientY };
      if (active) paint(p);
      else if (origin && Math.hypot(p.x - origin.x, p.y - origin.y) > SLOP) {
        clearTimeout(timer);
        origin = null;
      }
    };
    const onMouseUp = () => {
      window.removeEventListener("mousemove", onMouseMove);
      const selected = active;
      end();
      // 長押しになる前に離した時は、ふつうに押したことにする
      if (!selected) return;
      const swallow = (e: Event) => {
        e.stopPropagation();
        e.preventDefault();
      };
      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, true));
    };
    /** 長押しの途中で、絵をつまんで動かす操作が始まらないようにする */
    const onDragStart = (e: Event) => {
      if (origin || active) e.preventDefault();
    };
    const onMouseDown = (e: MouseEvent) => {
      // Mac の control + クリックは、右クリックとして扱う
      if (e.button !== 0 || e.ctrlKey) return;
      const p = { x: e.clientX, y: e.clientY };
      if (e.shiftKey) {
        // 文字が選択されないようにする
        e.preventDefault();
        begin(p);
      } else {
        if (!keyAt(p)) return;
        origin = p;
        timer = setTimeout(() => begin(p), HOLD_MS);
      }
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp, { once: true });
    };

    box.addEventListener("touchstart", onTouchStart, { passive: true });
    box.addEventListener("touchmove", onTouchMove, { passive: false });
    box.addEventListener("touchend", onTouchEnd);
    box.addEventListener("touchcancel", onTouchEnd);
    box.addEventListener("contextmenu", onContextMenu);
    box.addEventListener("mousedown", onMouseDown);
    box.addEventListener("dragstart", onDragStart);
    return () => {
      end();
      box.removeEventListener("touchstart", onTouchStart);
      box.removeEventListener("touchmove", onTouchMove);
      box.removeEventListener("touchend", onTouchEnd);
      box.removeEventListener("touchcancel", onTouchEnd);
      box.removeEventListener("contextmenu", onContextMenu);
      box.removeEventListener("mousedown", onMouseDown);
      box.removeEventListener("dragstart", onDragStart);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [ref, enabled]);
}
