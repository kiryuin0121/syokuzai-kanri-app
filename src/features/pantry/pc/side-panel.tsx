"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { Button, TextButton } from "@/components/ui/button";
import { PlusIcon } from "@/components/ui/icons";
import { EXIT, SPRING } from "@/lib/springs";
import { AddButton } from "../components/add-button";
import { ItemEditor, ItemHead } from "../components/item-editor";
import { useOpenRegister } from "../components/register/register-draft";
import type { Item } from "../schema";
import { usePantry, useUi } from "../state/provider";
import { useLayout } from "../use-layout";
import { type Candidates, useMultiItems } from "../use-lists";
import { MultiPanel, PickedPanel } from "./panels";
import { usePcNav } from "./use-pc-nav";

const AFTER_ADD = 260;

/** 右の欄。選んだ食材・まとめて変える操作・状態の選択のどれかを出し、下に主な操作を置く */
export function SidePanel({
  adding,
  candidates,
  item,
  shopping,
  onFinish,
}: {
  adding: boolean;
  candidates: Candidates;
  /** 状態を選んでいる品 */
  item?: Item;
  /** 「買った」にした品があるか */
  shopping: boolean;
  /** 買い物を終える */
  onFinish: () => void;
}) {
  const { ui, actions } = usePantry();
  const { openAdd } = usePcNav();
  const openRegister = useOpenRegister();
  const multiItems = useMultiItems();
  const panel = adding
    ? "add"
    : multiItems.length
      ? "multi"
      : item
        ? `item-${item.id}`
        : "empty";

  return (
    <section
      aria-label={adding ? "選んだ食材" : "状態を変える"}
      className="flex min-h-0 flex-col border-line border-l"
    >
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.div
            key={panel}
            layoutScroll
            className="absolute inset-0 overflow-y-auto p-6 duo:p-5"
            initial={{ opacity: 0, x: 22 }}
            animate={{
              opacity: 1,
              x: 0,
              transition: { ...SPRING.panel, delay: 0.07 },
            }}
            exit={{ opacity: 0, x: -14, transition: { duration: 0.14 } }}
          >
            {adding ? (
              <PickedPanel picked={candidates.picked} />
            ) : multiItems.length ? (
              <MultiPanel items={multiItems} />
            ) : item ? (
              <ItemPanel item={item} />
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>
      {adding && (
        <div className="shrink-0 px-6 duo:px-5 pt-3 pb-5 duo:pb-3">
          <TextButton onClick={() => openRegister()}>
            候補にない食材を登録
          </TextButton>
        </div>
      )}
      <div className="shrink-0 border-line border-t px-6 duo:px-5 pt-5 duo:pt-3 pb-6 duo:pb-safe-16">
        {adding ? (
          <div className="flex gap-2.5">
            <Button variant="sub" className="w-24" onClick={() => ui.close()}>
              やめる
            </Button>
            <AddButton
              count={candidates.picked.length}
              className="flex-1"
              onClick={() => {
                ui.setQuery("");
                ui.close();
                actions.addPicked(AFTER_ADD);
              }}
            />
          </div>
        ) : (
          <div className="relative flex flex-col gap-3">
            <AnimatePresence initial={false} mode="popLayout">
              {shopping && (
                <motion.div
                  key="finish"
                  initial={{ y: 24, opacity: 0 }}
                  animate={{ y: 0, opacity: 1, transition: SPRING.toast }}
                  exit={{ opacity: 0, transition: EXIT }}
                  className="w-full"
                >
                  <Button className="w-full" onClick={onFinish}>
                    買い物を終える
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
            <Button
              // 「決定」や「買い物を終える」が出ている間は、そちらを主にする
              variant={panel === "empty" && !shopping ? "main" : "sub"}
              className="w-full gap-2.5"
              onClick={() => openAdd()}
            >
              <PlusIcon />
              食材を追加
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

/** 状態の選択。Esc で、保存せずに閉じる */
function ItemPanel({ item }: { item: Item }) {
  const { ui, actions } = usePantry();
  const duo = useLayout() === "duo";
  const editing = useUi((s) => s.layers.at(-1)?.name === "item");
  useEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.isComposing) ui.close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, ui]);

  return (
    <ItemEditor
      item={item}
      head={
        <>
          <ItemHead
            item={item}
            imageSize={duo ? 40 : 56}
            className="gap-3.5 duo:mt-1 duo:mb-4 duo:gap-3"
          >
            <h2 className="truncate font-bold text-20">{item.name}</h2>
          </ItemHead>
          <p className="mt-6.5 mb-2 font-bold text-14 duo:hidden">状態</p>
        </>
      }
      dueLabelClassName="duo:mt-4"
      saveClassName="mt-6 duo:mt-5.5"
      onSave={(state, due) => {
        ui.close();
        actions.saveItem(item, state, due);
      }}
      onRemove={() => {
        ui.close();
        actions.removeItems([item]);
      }}
    />
  );
}
