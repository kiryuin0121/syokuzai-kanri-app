"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { type ReactNode, useState } from "react";
import { Button, TextButton } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import { Roll } from "@/components/ui/roll";
import { EXIT, SPRING } from "@/lib/springs";
import { FoodImage } from "../components/food-image";
import { StateOptions } from "../components/state-options";
import { whenLabel } from "../date";
import { changeText } from "../model";
import type { Item, ItemState } from "../schema";
import { usePantry } from "../state/provider";
import type { Candidate } from "../use-lists";

const RECENT_SHOWN = 10;

/** 右の欄の行（最近変えた品・選んだ品） */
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
            className="-mt-px flex h-[53px] w-full items-center gap-3 border-line border-y bg-white text-[15px]"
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

export function RecentPanel() {
  const { snapshot, now } = usePantry();
  const rows = snapshot.changes.slice(0, RECENT_SHOWN).flatMap((c) => {
    const item = c.after ?? c.before;
    if (!item) return [];
    return {
      key: c.id,
      name: item.name,
      icon: item.icon,
      text: changeText(c),
      when: whenLabel(c.createdAt, now),
    };
  });
  return (
    <>
      <h2 className="mb-2.5 font-bold text-[13px] text-ink-2">最近変えた品</h2>
      <MiniRows rows={rows}>
        {(row) => (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate">{row.name}</span>
              <span className="block truncate text-[13px] text-ink-2">
                {row.text}
              </span>
            </span>
            <span className="shrink-0 text-[13px] text-ink-2">{row.when}</span>
          </>
        )}
      </MiniRows>
    </>
  );
}

export function MultiPanel({ items }: { items: Item[] }) {
  const { ui, actions } = usePantry();
  const [state, setState] = useState<ItemState | null>(null);
  return (
    <LayoutGroup>
      <h2 className="font-bold text-[17px]" aria-live="polite">
        <Roll value={items.length} />
        品を選択中
      </h2>
      <div className="mt-3">
        <MiniRows rows={items.map((i) => ({ ...i, key: i.id }))} />
      </div>
      <motion.div layout="position" transition={SPRING.move}>
        <p className="mt-[22px] mb-2 font-bold text-[14px]">まとめて変える</p>
        <StateOptions
          label="まとめて変える"
          value={state}
          onChange={setState}
        />
        <Button
          className="mt-6 w-full"
          disabled={state === null}
          onClick={() => state && actions.saveMany(items, state)}
        >
          決定
        </Button>
        <div className="mt-5 text-center">
          <TextButton onClick={ui.clearMulti}>選択をやめる</TextButton>
        </div>
      </motion.div>
    </LayoutGroup>
  );
}

export function PickedPanel({ picked }: { picked: Candidate[] }) {
  const { ui } = usePantry();
  return (
    <LayoutGroup>
      <h2 className="font-bold text-[17px]" aria-live="polite">
        選んだ品
        <Roll
          value={picked.length}
          className="ml-2 font-normal text-[14px] text-ink-2"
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
      <motion.div layout="position" transition={SPRING.move}>
        <TextButton
          className="mt-[18px]"
          onClick={() => ui.open({ name: "register" })}
        >
          候補にない食材を登録
        </TextButton>
      </motion.div>
    </LayoutGroup>
  );
}
