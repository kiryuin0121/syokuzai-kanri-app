"use client";

import { motion, useIsPresent } from "motion/react";
import { spring } from "@/lib/springs";
import { PantryList } from "../components/pantry-list";
import { useOpenRegister } from "../components/register/register-draft";
import { Tile } from "../components/tile";
import {
  type CategoryScroll,
  useStartPosition,
} from "../scroll/use-category-scroll";
import { usePantry, useUi } from "../state/provider";
import { useDragSelect } from "../use-drag-select";
import type { Candidates } from "../use-lists";

/** 中央に重ねる候補の一覧。AnimatePresence の中に置く */
export function CandidatesPane({
  candidates,
  scroll,
  place,
  opened,
}: {
  candidates: Candidates;
  scroll: CategoryScroll;
  /** はじめに見せる分類（placeKey の値） */
  place?: string;
  /** 開くたびに変わる値 */
  opened: string;
}) {
  const { ui, today } = usePantry();
  const query = useUi((s) => s.candidateQuery);
  const openRegister = useOpenRegister();
  const present = useIsPresent();
  const picked = candidates.picked.map((p) => p.key);
  useStartPosition(scroll, { word: query, place, opened });
  useDragSelect(scroll.ref, picked, ui.togglePick, present);

  return (
    <motion.div
      layoutScroll
      {...scroll.scroller}
      initial={{ opacity: 0, y: 26 }}
      animate={{
        opacity: 1,
        y: 0,
        transition: { ...spring(0.46), delay: 0.06 },
      }}
      exit={{ opacity: 0, y: 20, transition: { duration: 0.16 } }}
      className="absolute inset-0 overflow-y-auto overscroll-contain px-10 duo:px-5 pt-6 duo:pt-4 pb-24"
    >
      <h2 className="mb-4 font-bold text-20">食材を追加</h2>
      <PantryList
        lead
        items={candidates.items}
        notes={candidates.notes}
        plus={
          query.trim()
            ? undefined
            : {
                label: "に食材を登録",
                onPress: openRegister,
              }
        }
      >
        {(c) => {
          const on = picked.includes(c.key);
          return (
            <Tile
              name={c.name}
              icon={c.icon}
              today={today}
              highlight={query}
              selected={on}
              mark={on ? "check" : "ring"}
              toggle
              onPress={() => ui.togglePick(c.key)}
            />
          );
        }}
      </PantryList>
      {candidates.items.length === 0 && (
        <p role="status" className="text-14 text-ink-2">
          「{query.trim()}」に合う候補はありません
        </p>
      )}
    </motion.div>
  );
}
