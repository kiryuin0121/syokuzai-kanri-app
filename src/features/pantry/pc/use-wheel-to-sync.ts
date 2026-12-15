"use client";

import { type RefObject, useEffect, useEffectEvent } from "react";
import { type ListSync, SYNC_HOLD } from "../components/list-sync";

/** これだけ間が空いたら、別のスクロールとみなす */
const GAP_MS = 200;
/** スクロールの量に対して、一覧を下げる割合。マウスのホイールなら3目盛りで同期する */
const RATIO = 0.2;

/**
 * 一覧が先頭にある時に、さらに上へスクロールすると同期する。
 * 下から一気に先頭まで送った時の勢いでは、同期しない。
 */
export function useWheelToSync(
  ref: RefObject<HTMLElement | null>,
  list: ListSync,
) {
  const isBusy = useEffectEvent(() => list.busy.current);
  const pullTo = useEffectEvent((to: number) => {
    list.setPhase("pull");
    list.moveTo(to);
  });
  const sync = useEffectEvent(() => void list.sync());
  const close = useEffectEvent(() => void list.close());

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let scrolling = false;
    let armed = false;
    let sum = 0;

    const cancel = () => {
      if (armed && sum > 0) close();
      armed = false;
      sum = 0;
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      if (!scrolling) {
        scrolling = true;
        armed = box.scrollTop <= 0 && !isBusy();
        sum = 0;
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        scrolling = false;
        cancel();
      }, GAP_MS);

      if (!armed || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.deltaY > 0) {
        cancel();
        return;
      }
      sum -= e.deltaY * (e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 33 : 1);
      if (sum * RATIO < SYNC_HOLD) {
        pullTo(sum * RATIO);
        return;
      }
      armed = false;
      sync();
    };

    box.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      clearTimeout(timer);
      box.removeEventListener("wheel", onWheel);
    };
  }, [ref]);
}
