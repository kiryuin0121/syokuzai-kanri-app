"use client";

import { type RefObject, useEffect, useEffectEvent } from "react";
import { type ListSync, SYNC_HOLD } from "../components/list-sync";

/** これだけ間が空いたら、スクロールをやめたとみなす */
const GAP_MS = 400;
/** スクロールの量に対して、一覧を下げる割合。マウスのホイールなら3目盛りで同期する */
const RATIO = 0.2;

/**
 * 一覧が先頭にある時に、さらに上へスクロールすると同期する。
 * 最新の状態なら、通信せずにそのことを伝える。
 * 先頭での上へのスクロールには、いつも何かの反応を返す。
 */
export function useWheelToSync(
  ref: RefObject<HTMLElement | null>,
  list: ListSync,
) {
  /** 同期か、結果の表示を始めたら true */
  const up = useEffectEvent((sum: number) => {
    if (list.busy.current) {
      list.keep();
      return true;
    }
    if (list.isFresh()) {
      void list.tell();
      return true;
    }
    if (sum * RATIO >= SYNC_HOLD) {
      void list.sync();
      return true;
    }
    list.setPhase("wheel");
    list.moveTo(sum * RATIO);
    return false;
  });
  const close = useEffectEvent(() => void list.close());
  const dismiss = useEffectEvent(() => list.dismiss());

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let sum = 0;

    const cancel = () => {
      clearTimeout(timer);
      if (sum > 0) close();
      sum = 0;
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.deltaY > 0) {
        cancel();
        dismiss();
        return;
      }
      if (box.scrollTop > 0 || e.deltaY === 0) return;
      clearTimeout(timer);
      sum -= e.deltaY * (e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 33 : 1);
      if (up(sum)) sum = 0;
      else timer = setTimeout(cancel, GAP_MS);
    };

    box.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      clearTimeout(timer);
      box.removeEventListener("wheel", onWheel);
    };
  }, [ref]);
}
