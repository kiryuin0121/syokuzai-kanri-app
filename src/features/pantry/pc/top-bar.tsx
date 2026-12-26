"use client";

import { motion } from "motion/react";
import { GearIcon } from "@/components/ui/icons";
import { SearchBox } from "@/components/ui/search-box";
import { SPRING } from "@/lib/springs";
import { usePantry, useUi } from "../state/provider";
import { usePcNav } from "./use-pc-nav";

/** 上の帯。検索欄と設定を置く。候補を開いている間は、候補の検索に変わる */
export function TopBar({ adding }: { adding: boolean }) {
  const { ui } = usePantry();
  const { go, closeItem } = usePcNav();
  const query = useUi((s) => s.query);
  const candidateQuery = useUi((s) => s.candidateQuery);
  return (
    <header className="col-span-2 flex items-center gap-6 border-line border-b pr-8 pl-10 duo:px-5">
      {adding ? (
        <SearchBox
          key="add"
          clearable
          className="h-10 pointer-coarse:h-11 w-75"
          inputClassName="text-15"
          label="候補から探す"
          placeholder="候補から探す"
          value={candidateQuery}
          onChange={ui.setCandidateQuery}
        />
      ) : (
        <SearchBox
          key="inventory"
          clearable
          className="h-10 pointer-coarse:h-11 w-75"
          inputClassName="text-15"
          label="在庫を探す"
          placeholder="在庫を探す"
          value={query}
          onChange={(q) => {
            closeItem();
            ui.setQuery(q);
          }}
        />
      )}
      <motion.button
        type="button"
        whileTap={{ scale: 0.95 }}
        transition={SPRING.press}
        onClick={() => go({ name: "settings" })}
        className="-mr-2.5 ml-auto flex h-10 pointer-coarse:h-11 items-center gap-2 rounded-lg px-2.5 text-15 transition-colors hover:bg-hover"
      >
        <GearIcon />
        設定
      </motion.button>
    </header>
  );
}
