"use client";

import { AnimatePresence, motion } from "motion/react";
import { TextButton } from "@/components/ui/button";
import { SPRING } from "@/lib/springs";
import { similarCandidate } from "../../model";
import { usePantry } from "../../state/provider";
import { FoodImage } from "../food-image";

/** 打った名前に近い候補があれば、それを選べるようにする */
export function SimilarNotice({ name }: { name: string }) {
  const { ui, store, snapshot } = usePantry();
  const similar = similarCandidate(
    name,
    new Set(snapshot.items.map((i) => i.candidateId)),
  );
  return (
    <AnimatePresence initial={false}>
      {similar && (
        <motion.div
          key={similar.id}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={SPRING.move}
          className="overflow-hidden"
        >
          <div className="mt-2 flex items-center gap-3 rounded-input border border-line bg-side px-3 py-2.5">
            <FoodImage icon={similar.icon} name={similar.name} size={32} />
            <div>
              <p className="mb-[3px] text-12 text-ink-2">候補にあります</p>
              <p>{similar.name}</p>
            </div>
            <TextButton
              className="ml-auto font-bold"
              onClick={() => {
                if (!store.getState().picks.includes(similar.id)) {
                  ui.togglePick(similar.id);
                }
                ui.close();
              }}
            >
              {similar.name}を選ぶ
            </TextButton>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
