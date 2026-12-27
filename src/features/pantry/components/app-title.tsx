"use client";

import { motion } from "motion/react";
import { APP_NAME } from "@/lib/app";
import { SPRING } from "@/lib/springs";

/** 左上のアプリ名。押すと、「すべて」の一覧の先頭に戻る */
export function AppTitle({
  className,
  onPress,
}: {
  className?: string;
  onPress: () => void;
}) {
  return (
    <h1 className={className}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.95 }}
        transition={SPRING.press}
        onClick={onPress}
        // 見た目を変えずに、押せる範囲だけを広げる
        className="relative select-none after:absolute after:-inset-x-2 after:-inset-y-3.5"
      >
        {APP_NAME}
      </motion.button>
    </h1>
  );
}
