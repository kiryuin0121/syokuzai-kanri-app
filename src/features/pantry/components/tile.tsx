"use client";

import {
  AnimatePresence,
  motion,
  useAnimate,
  useReducedMotion,
} from "motion/react";
import { type ReactNode, useEffect, useRef } from "react";
import { frame, frameSelected } from "@/components/ui/frame";
import { CheckIcon, RingIcon, TickIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { EXIT, SPRING } from "@/lib/springs";
import { dueLabel, isDueSoon } from "../date";
import { normalize } from "../model";
import { type ItemState, STATE_LABEL } from "../schema";
import { useLayout } from "../use-layout";
import { FoodImage } from "./food-image";

export type TileProps = {
  name: string;
  icon: string | null;
  state?: ItemState;
  due?: string | null;
  today: string;
  /** 枠を太い黒にする */
  selected?: boolean;
  /** 左上の丸 */
  mark?: "ring" | "check";
  bought?: boolean;
  highlight?: string;
  /** カーソルを乗せた時に、複数選択の丸を出す（PC） */
  onMark?: () => void;
  /** 押すと選択が切り替わる品か。読み上げに使う */
  toggle?: boolean;
  onPress: () => void;
};

const LOOK: Record<ItemState, string> = {
  aru: "bg-white outline-tile-aru",
  suk: "bg-white outline-tile-suk",
  nai: "bg-nai-bg outline-tile-nai",
};

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: 分岐は、状態ごとの見た目の出し分けだけ
export function Tile({
  name,
  icon,
  state: given,
  due = null,
  today,
  selected,
  mark,
  bought,
  highlight,
  onMark,
  toggle,
  onPress,
}: TileProps) {
  const pc = useLayout() === "pc";
  const state = given ?? "aru";
  const shown = bought ? "aru" : state;
  const soon = isDueSoon(due, today);
  const label = [
    name,
    bought ? "買った" : given && STATE_LABEL[given],
    due && !bought ? `期限 ${dueLabel(due, today)}` : null,
  ]
    .filter(Boolean)
    .join("、");

  return (
    <motion.div
      className="group relative h-full"
      whileTap={{ scale: pc ? 0.95 : 0.93 }}
      transition={SPRING.press}
    >
      <button
        type="button"
        onClick={onPress}
        aria-label={label}
        aria-pressed={toggle ? mark === "check" : undefined}
        className={cn(
          "flex h-full min-h-27 w-full select-none flex-col [-webkit-touch-callout:none] items-center rounded-tile pt-5.5 pb-2 text-center transition-[background-color,outline-color,outline-width,outline-offset] duration-300 ease-out pc:min-h-31.5 pc:pt-6",
          "focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-ink",
          frame,
          LOOK[shown],
          selected ? frameSelected : "pc:hover:outline-control",
        )}
      >
        <Pop
          on={shown}
          className={cn(
            "mb-1.25 block transition-opacity duration-300 pc:mb-1.5",
            bought && "opacity-55",
          )}
        >
          <FoodImage icon={icon} name={name} size={pc ? 54 : 44} />
        </Pop>
        <span
          className={cn(
            "relative max-w-full overflow-hidden text-ellipsis whitespace-nowrap px-0.5 text-14 transition-colors duration-300",
            name.length >= 7 && "text-12 tracking-[-0.02em]",
            bought && "text-ink-2",
          )}
        >
          <Marked text={name} query={highlight} />
          <motion.span
            aria-hidden
            className="absolute inset-x-0 top-[52%] h-px origin-left bg-ink-2"
            initial={false}
            animate={{ scaleX: bought ? 1 : 0 }}
            transition={{ duration: bought ? 0.3 : 0.12, ease: "easeInOut" }}
          />
        </span>
        {bought ? (
          <motion.span
            key="bought"
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING.enter, delay: 0.1 }}
            className="mt-0.5 flex items-center gap-1 font-bold text-12"
          >
            <TickIcon />
            買った
          </motion.span>
        ) : due ? (
          <span
            className={cn(
              "mt-px text-12",
              soon ? "font-bold text-red" : "text-ink-2",
            )}
          >
            {dueLabel(due, today)}
          </span>
        ) : null}
      </button>

      <AnimatePresence initial={false}>
        {!bought && state !== "aru" && (
          <motion.span
            key={state}
            aria-hidden
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{
              scale: 1,
              opacity: 1,
              transition: { ...SPRING.pop, delay: 0.08 },
            }}
            exit={{ scale: 0.5, opacity: 0, transition: EXIT }}
            className={cn(
              "pointer-events-none absolute top-1 right-1 rounded-[3px] font-bold text-13 leading-3.5",
              state === "nai"
                ? "bg-red px-1.5 py-[3px] text-white"
                : "border-[1.5px] border-red bg-suk-tag px-1.125 py-[1.5px] text-red",
            )}
          >
            {STATE_LABEL[state]}
          </motion.span>
        )}
      </AnimatePresence>

      {!onMark && <Mark mark={mark} />}
      {onMark && (
        <button
          type="button"
          onClick={onMark}
          aria-label={`${name}を選ぶ`}
          aria-pressed={mark === "check"}
          className={cn(
            // 指では、品の角を押しただけで選んでしまわないようにする
            "pointer-coarse:pointer-events-none absolute top-0 left-0 size-8 rounded-tile transition-opacity duration-150",
            mark
              ? "opacity-100"
              : "opacity-0 focus-visible:opacity-100 group-hover:opacity-100",
          )}
        >
          <Mark mark={mark ?? "ring"} />
        </button>
      )}
    </motion.div>
  );
}

/** 左上の丸。はじめから出ている時は、動かさない */
function Mark({ mark }: { mark: TileProps["mark"] }) {
  return (
    <AnimatePresence initial={false}>
      {mark && (
        <motion.span
          key={mark}
          aria-hidden
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={SPRING.pop}
          className="pointer-events-none absolute top-1.25 left-1.25"
        >
          {mark === "check" ? <CheckIcon /> : <RingIcon />}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/** on が変わった時だけ、軽く弾ませる。中身は作り直さない */
function Pop({
  on,
  className,
  children,
}: {
  on: string;
  className?: string;
  children: ReactNode;
}) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const reduced = useReducedMotion();
  const last = useRef(on);
  useEffect(() => {
    if (last.current === on) return;
    last.current = on;
    if (!reduced) animate(scope.current, { scale: [0.86, 1] }, SPRING.pop);
  }, [on, reduced, animate, scope]);
  return (
    <span ref={scope} className={className}>
      {children}
    </span>
  );
}

/** 検索の語に合う文字へ、色を付ける */
function Marked({ text, query }: { text: string; query?: string }) {
  const q = normalize(query?.trim() ?? "");
  const at = q ? normalize(text).indexOf(q) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-highlight text-inherit">
        {text.slice(at, at + q.length)}
      </mark>
      {text.slice(at + q.length)}
    </>
  );
}
