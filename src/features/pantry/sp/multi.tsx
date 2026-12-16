"use client";

import { motion } from "motion/react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { Button, TextButton } from "@/components/ui/button";
import { Roll } from "@/components/ui/roll";
import { SPRING } from "@/lib/springs";
import { StateOptions } from "../components/state-options";
import type { Item, ItemState } from "../schema";
import { usePantry } from "../state/provider";

/** 複数選択の間、一覧の下に出す操作。AnimatePresence の中に置く */
export function MultiBar({ items }: { items: Item[] }) {
  const { ui, actions } = usePantry();
  return (
    <motion.section
      aria-label="選択中の品"
      initial={{ y: "100%" }}
      animate={{ y: 0, transition: SPRING.sheet }}
      exit={{ y: "102%", transition: SPRING.sheetOut }}
      className="absolute inset-x-0 bottom-0 z-6 border-line-bar border-t bg-white px-4 pt-3 short:flex short:items-center short:gap-6 short:pb-safe-12 pb-safe-16"
    >
      <div className="flex flex-1 items-center justify-between gap-4">
        <h2 className="font-bold text-17" aria-live="polite">
          <Roll value={items.length} />
          品を選択中
        </h2>
        <TextButton className="shrink-0" onClick={ui.clearMulti}>
          選択をやめる
        </TextButton>
      </div>
      <div className="mt-3.5 short:mt-0 flex short:w-80 gap-2.5">
        <Button
          variant="sub"
          className="flex-1"
          onClick={() => actions.removeItems(items)}
        >
          一覧から外す
        </Button>
        <Button className="flex-1" onClick={() => ui.open({ name: "multi" })}>
          状態を変える
        </Button>
      </div>
    </motion.section>
  );
}

/** 選んだ品の状態をまとめて変える、面の中身 */
export function MultiEditor({
  count,
  onSave,
}: {
  count: number;
  onSave: (state: ItemState) => void;
}) {
  const [state, setState] = useState<ItemState | null>(null);
  return (
    <>
      <Dialog.Title className="mt-1 mb-4 font-bold text-18">
        {count}品をまとめて変える
      </Dialog.Title>
      <StateOptions label="まとめて変える" value={state} onChange={setState} />
      <Button
        className="mt-5.5 w-full"
        disabled={state === null}
        onClick={() => state && onSave(state)}
      >
        決定
      </Button>
    </>
  );
}
