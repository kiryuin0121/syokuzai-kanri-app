"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button, TextButton } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import { inParens, Roll } from "@/components/ui/roll";
import { EXIT, SPRING } from "@/lib/springs";
import { FoodImage } from "../components/food-image";
import { StateOptions } from "../components/state-options";
import type { Item, ItemState } from "../schema";
import { usePantry } from "../state/provider";
import type { Candidate } from "../use-lists";

/** 右の欄の行（選んだ食材・選択中の品） */
function MiniRows<
  T extends { key: string; name: string; icon: string | null },
>({ rows, children }: { rows: T[]; children?: (row: T) => ReactNode }) {
  return (
    <ul className="relative">
      <AnimatePresence initial={false} mode="popLayout">
        {rows.map((row) => (
          <motion.li
            key={row.key}
            layout="position"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: EXIT }}
            transition={SPRING.move}
            className="-mt-px flex h-13.25 w-full items-center gap-3 border-line border-y bg-white text-15"
          >
            <FoodImage icon={row.icon} name={row.name} size={32} />
            {children?.(row) ?? (
              <span className="min-w-0 truncate">{row.name}</span>
            )}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

/**
 * 選択中の品と、まとめて変える操作。操作は品の並びのすぐ下に置き、品が増えると下がる。
 * 欄の下端に着いたらそこで止まり、品の並びだけがスクロールする
 */
export function MultiPanel({ items }: { items: Item[] }) {
  const { ui, actions } = usePantry();
  const [state, setState] = useState<ItemState | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const count = useRef(items.length);
  // 選んだ品は末尾に加わるので、増えた時は見える所まで送る
  useEffect(() => {
    if (items.length > count.current) {
      list.current?.scrollTo({ top: list.current.scrollHeight });
    }
    count.current = items.length;
  }, [items.length]);
  return (
    <LayoutGroup>
      <div className="flex h-full flex-col">
        <div className="flex shrink-0 items-center justify-between gap-4">
          <h2 className="font-bold text-17" aria-live="polite">
            <Roll value={items.length} />
            品を選択中
          </h2>
          <TextButton className="shrink-0" onClick={ui.clearMulti}>
            選択をやめる
          </TextButton>
        </div>
        <motion.div
          ref={list}
          layoutScroll
          className="relative mt-3 min-h-13 overflow-y-auto overscroll-contain"
        >
          <MiniRows rows={items.map((i) => ({ ...i, key: i.id }))} />
        </motion.div>
        <motion.div
          layout="position"
          transition={SPRING.move}
          className="relative -mt-px shrink-0 border-line border-t bg-white pt-4"
        >
          <p className="mb-2 font-bold text-14">まとめて変える</p>
          <StateOptions
            label="まとめて変える"
            value={state}
            onChange={setState}
          />
          <Button
            className="mt-5 w-full"
            disabled={state === null}
            onClick={() => state && actions.saveMany(items, state)}
          >
            決定
          </Button>
          <div className="mt-5 text-center">
            <TextButton onClick={() => actions.removeItems(items)}>
              一覧から外す
            </TextButton>
          </div>
        </motion.div>
      </div>
    </LayoutGroup>
  );
}

export function PickedPanel({ picked }: { picked: Candidate[] }) {
  const { ui } = usePantry();
  return (
    <LayoutGroup>
      <h2 className="font-bold text-17" aria-live="polite">
        選んだ食材
        <Roll
          value={picked.length}
          format={inParens}
          className="ml-2 font-normal text-14 text-ink-2"
        />
      </h2>
      <div className="mt-3">
        <MiniRows rows={picked}>
          {(row) => (
            <>
              <span className="min-w-0 flex-1 truncate">{row.name}</span>
              <button
                type="button"
                aria-label={`${row.name}を選択から外す`}
                onClick={() => ui.togglePick(row.key)}
                className="flex size-8 shrink-0 items-center justify-center rounded-lg hover:bg-[#f0f0f0]"
              >
                <CloseIcon />
              </button>
            </>
          )}
        </MiniRows>
      </div>
    </LayoutGroup>
  );
}
