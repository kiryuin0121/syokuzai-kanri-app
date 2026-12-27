"use client";

import { AnimatePresence } from "motion/react";
import { Toast } from "../components/toast";
import { useCategoryScroll } from "../scroll/use-category-scroll";
import { usePantry, useUi } from "../state/provider";
import type { View } from "../state/ui";
import { useCandidates, useInventory } from "../use-lists";
import { CandidatesPane } from "./candidates-pane";
import { Dialogs } from "./dialogs";
import { SidePanel } from "./side-panel";
import { Sidebar } from "./sidebar";
import { StockPane } from "./stock-pane";
import { TopBar } from "./top-bar";
import { usePcNav } from "./use-pc-nav";

/** 3列の配置。duo: は、iPhone Duo を開いて横にした時の、指で使う詰めた寸法 */
export function PcApp() {
  const { ui, snapshot } = usePantry();
  const { closeItem } = usePcNav();
  const query = useUi((s) => s.query);
  const view = useUi((s) => s.view);
  const bought = useUi((s) => s.bought);
  const add = useUi((s) => s.layers.find((l) => l.name === "add"));
  const itemId = useUi((s) => s.layers.find((l) => l.name === "item")?.id);
  const item = snapshot.items.find((i) => i.id === itemId);
  const adding = add !== undefined;
  const buying = view === "buy" && !query.trim();

  // 分類は左の欄に、品は中央に出すので、一覧とその位置はここで持つ
  const inventory = useInventory(query);
  const scroll = useCategoryScroll("home", inventory.shownCategories);
  const candidates = useCandidates(useUi((s) => s.candidateQuery));
  const addScroll = useCategoryScroll("add", candidates.categories);

  const changeView = (next: View) => {
    closeItem();
    scroll.toTop();
    ui.setView(next);
  };
  /** 検索や候補など、開いている物をすべて閉じて、「すべて」の一覧の先頭に戻る */
  const goHome = () => {
    ui.close(Number.POSITIVE_INFINITY);
    ui.setQuery("");
    changeView("all");
  };

  return (
    <div className="fixed inset-0 grid duo:grid-cols-[12.5rem_minmax(0,1fr)_18rem] grid-cols-[14.5rem_minmax(0,1fr)_20rem] duo:grid-rows-[4rem_minmax(0,1fr)] grid-rows-[4.5rem_minmax(0,1fr)] overflow-hidden bg-white pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <Sidebar
        adding={adding}
        inventory={inventory}
        scroll={scroll}
        candidates={candidates}
        addScroll={addScroll}
        onHome={goHome}
      />
      <TopBar adding={adding} />
      <main className="relative min-h-0 overflow-hidden">
        <StockPane
          adding={adding}
          inventory={inventory}
          scroll={scroll}
          selected={item?.id}
          changeView={changeView}
        />
        <AnimatePresence initial={false}>
          {add && (
            <CandidatesPane
              key="add"
              candidates={candidates}
              scroll={addScroll}
              place={add.place}
              opened={add.id}
            />
          )}
        </AnimatePresence>
        <Toast
          hide={buying}
          className="bottom-7 duo:inset-x-5 duo:bottom-safe-16 left-1/2 z-6 w-110 -translate-x-1/2 duo:w-auto duo:translate-x-0"
        />
      </main>
      <SidePanel
        adding={adding}
        candidates={candidates}
        item={item}
        shopping={buying && Object.keys(bought).length > 0}
        onFinish={() => changeView("all")}
      />
      <Dialogs />
    </div>
  );
}
