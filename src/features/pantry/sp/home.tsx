"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLayoutEffect } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { GearIcon, PlusIcon, SearchIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { EXIT, SPRING, spring } from "@/lib/springs";
import { AppTitle } from "../components/app-title";
import { EmptyNotice } from "../components/empty-notice";
import { SyncStatus, useListSync } from "../components/list-sync";
import { PantryList } from "../components/pantry-list";
import { SyncAlert } from "../components/sync-alert";
import { Tile } from "../components/tile";
import { Toast } from "../components/toast";
import { ViewSwitch } from "../components/view-switch";
import { useCategoryScroll } from "../scroll/use-category-scroll";
import { usePantry, useUi } from "../state/provider";
import type { View } from "../state/ui";
import { useDragSelect } from "../use-drag-select";
import { useInventory, useMultiItems } from "../use-lists";
import { usePullToSync } from "../use-pull-to-sync";
import { CategoryPager } from "./category-pager";
import { CategoryTabs } from "./category-tabs";
import { MultiBar } from "./multi";

/** 在庫一覧の画面。selected は、状態を選んでいる品の id */
export function Home({ selected }: { selected?: string }) {
  const { ui, snapshot, actions, today } = usePantry();
  const view = useUi((s) => s.view);
  const bought = useUi((s) => s.bought);
  const toast = useUi((s) => s.toast);
  const inventory = useInventory();
  const scroll = useCategoryScroll("home", inventory.shownCategories, {
    tail: true,
  });
  const { restore } = scroll;
  useLayoutEffect(() => void restore(), [restore]);
  const sync = useListSync();
  usePullToSync(scroll.ref, sync);
  const buying = view === "buy";
  const shopping = buying && Object.keys(bought).length > 0;
  const multiItems = useMultiItems();
  const multi = multiItems.map((i) => i.id);
  const selecting = multi.length > 0;
  const toggleBought = (id: string) => {
    const target = snapshot.items.find((i) => i.id === id);
    if (target) actions.toggleBought(target);
  };
  // 買うものの表示では、なぞった品を続けて「買った」にする
  useDragSelect(
    scroll.ref,
    buying ? Object.keys(bought) : multi,
    buying ? toggleBought : ui.toggleMulti,
    view === "all" || buying,
  );

  const change = (next: View) => {
    scroll.toTop();
    ui.setView(next);
  };

  return (
    <div className="absolute inset-0 flex flex-col bg-white pt-[env(safe-area-inset-top)]">
      <div className="shrink-0 short:flex short:items-center">
        <header className="flex h-[max(3.5rem,54px)] short:contents items-center pr-1 pl-4">
          <AppTitle
            className="short:ml-4 whitespace-nowrap font-bold text-19"
            onPress={() => change("all")}
          />
          <div className="ml-2.5">
            <SyncAlert />
          </div>
          <IconButton
            className="short:order-2 ml-auto short:ml-0 size-[max(3.125rem,48px)]"
            aria-label="在庫を探す"
            onClick={() => ui.open({ name: "search" })}
          >
            <SearchIcon className="size-[max(1.5rem,24px)]" />
          </IconButton>
          <IconButton
            className="short:order-2 short:mr-1 size-[max(3.125rem,48px)]"
            aria-label="設定"
            onClick={() => ui.open({ name: "settings" })}
          >
            <GearIcon className="size-[max(1.625rem,26px)]" />
          </IconButton>
        </header>
        <div className="short:order-1 short:min-w-0 short:flex-1 px-4 short:px-2 pt-0.5 short:pt-1">
          <ViewSwitch
            value={view}
            buy={inventory.buy}
            due={inventory.due}
            onChange={change}
          />
        </div>
      </div>
      <CategoryTabs
        id="home"
        // 一覧の分類の見出しと同じ大きさ
        tabClassName="text-17"
        categories={inventory.shownCategories}
        current={scroll.current}
        onSelect={scroll.jump}
      />
      <CategoryPager scroll={scroll}>
        <SyncStatus sync={sync} />
        <motion.main
          layoutScroll
          style={{ y: sync.y }}
          {...scroll.scroller}
          className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-[max(8rem,var(--tail,0px))]"
        >
          <PantryList
            items={inventory.items}
            counts={view === "due" ? undefined : inventory.headCounts}
            plus={
              view === "all"
                ? {
                    label: "の食材を追加",
                    onPress: (place) => ui.open({ name: "add", place }),
                  }
                : undefined
            }
          >
            {(item) => {
              const marked = multi.includes(item.id);
              const checked = marked || (buying && !!bought[item.id]);
              return (
                <Tile
                  name={item.name}
                  icon={item.icon}
                  state={item.state}
                  due={item.due}
                  today={today}
                  selected={selected === item.id || marked}
                  bought={buying && !!bought[item.id]}
                  mark={
                    checked ? "check" : buying || selecting ? "ring" : undefined
                  }
                  toggle={buying || selecting}
                  onPress={() => {
                    if (buying) actions.toggleBought(item);
                    else if (selecting) ui.toggleMulti(item.id);
                    else ui.open({ name: "item", id: item.id });
                  }}
                />
              );
            }}
          </PantryList>
          <EmptyNotice show={inventory.items.length === 0} view={view} />
        </motion.main>
      </CategoryPager>

      <div className="pointer-events-none absolute inset-x-4 bottom-safe-16 z-6">
        <motion.div
          initial={false}
          animate={{ y: toast && !buying && !selecting ? "-3.75rem" : "0rem" }}
          transition={spring(0.46, 0.14)}
          className="flex items-center justify-end gap-3"
        >
          <AnimatePresence initial={false}>
            {shopping && (
              <motion.div
                key="finish"
                initial={{ y: 90, opacity: 0 }}
                animate={{ y: 0, opacity: 1, transition: SPRING.toast }}
                exit={{ y: 24, opacity: 0, transition: EXIT }}
                className="pointer-events-auto min-w-0 flex-1"
              >
                <Button
                  className="h-14 w-full rounded-full"
                  onClick={() => change("all")}
                >
                  買い物を終える
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
          <motion.button
            type="button"
            aria-label="食材を追加"
            // 複数選択の間は、下から出る操作の後ろに隠れる
            inert={selecting}
            onClick={() => ui.open({ name: "add" })}
            whileTap={{ scale: 0.93 }}
            transition={SPRING.press}
            className={cn(
              "pointer-events-auto flex size-14 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-150",
              // 「買い物を終える」が出ている間は、そちらを主にする
              shopping
                ? "border-control bg-white text-ink"
                : "border-ink bg-ink text-white",
            )}
          >
            <PlusIcon />
          </motion.button>
        </motion.div>
        <Toast
          swipe
          hide={buying || selecting}
          className="inset-x-0 bottom-0 mx-auto max-w-132"
        />
      </div>
      <AnimatePresence>
        {selecting && <MultiBar key="multi" items={multiItems} />}
      </AnimatePresence>
    </div>
  );
}
