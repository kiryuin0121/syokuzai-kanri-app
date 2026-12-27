"use client";

import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { SearchBox } from "@/components/ui/search-box";
import { SPRING, spring } from "@/lib/springs";
import { PantryList } from "../components/pantry-list";
import { SearchCandidates } from "../components/search-candidates";
import { Tile } from "../components/tile";
import { usePantry, useUi } from "../state/provider";
import { useInventory } from "../use-lists";

/** 在庫を探す画面。AnimatePresence の中に置く */
export function Search() {
  const { ui, today } = usePantry();
  const query = useUi((s) => s.query);
  const { items, headCounts } = useInventory(query);
  const input = useRef<HTMLInputElement>(null);
  const word = query.trim();

  useEffect(() => input.current?.focus({ preventScroll: true }), []);

  return (
    <motion.div
      role="dialog"
      aria-label="在庫を探す"
      className="absolute inset-0 z-10 flex flex-col bg-white pt-[env(safe-area-inset-top)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.2 } }}
      exit={{ opacity: 0, transition: { duration: 0.24 } }}
    >
      <div className="flex shrink-0 items-center gap-2.5 border-line border-b px-4 pt-1 pb-2.5">
        <motion.div
          className="min-w-0 flex-1"
          initial={{ clipPath: "inset(0% 0% 0% 62%)" }}
          animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
          transition={spring(0.44)}
        >
          <SearchBox
            ref={input}
            className="h-10"
            enterKeyHint="search"
            label="在庫を探す"
            value={query}
            onChange={ui.setQuery}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.currentTarget.blur();
              }
            }}
          />
        </motion.div>
        <motion.button
          type="button"
          initial={{ x: 30, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={SPRING.move}
          onClick={() => ui.close()}
          className="-my-0.5 -mr-2 tap-h-11 shrink-0 px-2 text-15"
        >
          やめる
        </motion.button>
      </div>
      {word && (
        <motion.div
          layoutScroll
          className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-safe-40"
        >
          <p role="status" className="mb-2.5 text-13 text-ink-2">
            在庫の中で「{word}」を含む {items.length}品
          </p>
          <PantryList items={items} counts={headCounts}>
            {(item) => (
              <Tile
                name={item.name}
                icon={item.icon}
                state={item.state}
                due={item.due}
                today={today}
                highlight={word}
                onPress={() => ui.open({ name: "item", id: item.id })}
              />
            )}
          </PantryList>
          <SearchCandidates word={word} />
        </motion.div>
      )}
    </motion.div>
  );
}
