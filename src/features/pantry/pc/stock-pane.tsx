"use client";

import { motion } from "motion/react";
import { spring } from "@/lib/springs";
import { EmptyNotice } from "../components/empty-notice";
import { SyncStatus, useListSync } from "../components/list-sync";
import { PantryList } from "../components/pantry-list";
import { SearchCandidates } from "../components/search-candidates";
import { Tile } from "../components/tile";
import { ViewSwitch } from "../components/view-switch";
import {
  type CategoryScroll,
  useStartPosition,
} from "../scroll/use-category-scroll";
import { usePantry, useUi } from "../state/provider";
import type { View } from "../state/ui";
import { useDragSelect } from "../use-drag-select";
import type { Inventory } from "../use-lists";
import { usePullToSync } from "../use-pull-to-sync";
import { usePcNav } from "./use-pc-nav";
import { useWheelToSync } from "./use-wheel-to-sync";

/** 中央の在庫一覧。候補を開いている間は、後ろに隠れる */
export function StockPane({
  adding,
  inventory,
  scroll,
  selected,
  changeView,
}: {
  adding: boolean;
  inventory: Inventory;
  scroll: CategoryScroll;
  /** 状態を選んでいる品の id */
  selected?: string;
  changeView: (view: View) => void;
}) {
  const { snapshot, today, actions } = usePantry();
  const { go, openAdd, toggleMulti } = usePcNav();
  const view = useUi((s) => s.view);
  const bought = useUi((s) => s.bought);
  const multi = useUi((s) => s.multi);
  const word = useUi((s) => s.query).trim();
  const canMark = view === "all" && !word;
  const buying = view === "buy" && !word;

  useStartPosition(scroll, { word });
  const sync = useListSync();
  useWheelToSync(scroll.ref, sync);
  usePullToSync(scroll.ref, sync);

  const toggleBought = (id: string) => {
    const target = snapshot.items.find((i) => i.id === id);
    if (target) actions.toggleBought(target);
  };
  // 買うものの表示では、なぞった品を続けて「買った」にする
  useDragSelect(
    scroll.ref,
    buying ? Object.keys(bought) : multi,
    buying ? toggleBought : toggleMulti,
    (canMark || buying) && !adding,
  );

  return (
    <motion.div
      layoutRoot
      inert={adding}
      initial={false}
      animate={
        adding
          ? { opacity: 0, y: -14, transition: { duration: 0.16 } }
          : {
              opacity: 1,
              y: 0,
              transition: { ...spring(0.46), delay: 0.06 },
            }
      }
      className="absolute inset-0 flex flex-col"
    >
      <div className="mx-10 duo:mx-5 shrink-0 border-line-strong border-b pt-6 duo:pt-3 pb-5 duo:pb-3">
        {word ? (
          <p
            role="status"
            className="flex h-10 items-center text-14 text-ink-2"
          >
            在庫の中で「{word}」を含む {inventory.items.length}品
          </p>
        ) : (
          <div className="w-95 duo:w-auto">
            <ViewSwitch
              value={view}
              buy={inventory.buy}
              due={inventory.due}
              onChange={changeView}
            />
          </div>
        )}
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <SyncStatus sync={sync} />
        <motion.div
          // 一覧を下げている間も、品の位置を正しく測れるようにする
          layoutRoot
          style={{ y: sync.y }}
          className="absolute inset-0"
        >
          <motion.div
            layoutScroll
            {...scroll.scroller}
            className="absolute inset-0 overflow-y-auto overscroll-contain px-10 duo:px-5 pt-3.5 pb-24"
          >
            <PantryList
              items={inventory.items}
              counts={
                view === "due" && !word ? undefined : inventory.headCounts
              }
              plus={
                canMark
                  ? { label: "の食材を追加", onPress: openAdd }
                  : undefined
              }
            >
              {(i) => {
                const marked = multi.includes(i.id);
                const checked = marked || (buying && !!bought[i.id]);
                return (
                  <Tile
                    name={i.name}
                    icon={i.icon}
                    state={i.state}
                    due={i.due}
                    today={today}
                    highlight={word}
                    selected={selected === i.id || marked}
                    bought={buying && !!bought[i.id]}
                    mark={checked ? "check" : buying ? "ring" : undefined}
                    toggle={buying}
                    onMark={canMark ? () => toggleMulti(i.id) : undefined}
                    onPress={() => {
                      if (buying) actions.toggleBought(i);
                      else if (multi.length) toggleMulti(i.id);
                      else go({ name: "item", id: i.id });
                    }}
                  />
                );
              }}
            </PantryList>
            <EmptyNotice
              show={!word && inventory.items.length === 0}
              view={view}
            />
            {word && <SearchCandidates word={word} className="w-90" />}
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}
