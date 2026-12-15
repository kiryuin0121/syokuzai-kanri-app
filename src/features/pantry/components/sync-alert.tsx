"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { SPRING } from "@/lib/springs";
import { usePantry, useSyncStatus } from "../state/provider";

/** 同期に失敗した時だけ、アプリ名の横に出す。押すと再試行する */
export function SyncAlert() {
  const { outbox } = usePantry();
  const status = useSyncStatus();
  const [retrying, setRetrying] = useState(false);
  return (
    <AnimatePresence>
      {(status === "failed" || retrying) && (
        <motion.button
          type="button"
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          transition={SPRING.move}
          disabled={retrying}
          onClick={async () => {
            setRetrying(true);
            await outbox.sync();
            setRetrying(false);
          }}
          className="relative flex items-center gap-1.5 whitespace-nowrap font-bold text-[13px] after:absolute after:-inset-x-2 after:-inset-y-3.5"
        >
          {retrying ? (
            <>
              <span className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />
              同期中
            </>
          ) : (
            <span className="underline underline-offset-2">同期できません</span>
          )}
        </motion.button>
      )}
    </AnimatePresence>
  );
}
