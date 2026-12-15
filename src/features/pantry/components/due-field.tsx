"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { fieldBox, Label } from "@/components/ui/field";
import { CloseIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/springs";
import { shortDate } from "../date";

/** 期限。押すと OS 標準の日付の選択を出す */
export function DueField({
  value,
  onChange,
  className,
  labelClassName,
}: {
  value: string | null;
  onChange: (due: string | null) => void;
  className?: string;
  labelClassName?: string;
}) {
  const id = useId();
  return (
    <>
      <Label htmlFor={id} optional className={labelClassName}>
        期限
      </Label>
      <div className={cn(fieldBox, className)}>
        <motion.span
          key={value}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING.enter}
          aria-hidden
          className={cn(value === null && "text-[15px] text-ink-2")}
        >
          {value ? shortDate(value) : "＋ 期限を入れる"}
        </motion.span>
        <input
          id={id}
          type="date"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value || null)}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker();
            } catch {
              // 対応していないブラウザでは、標準の開き方に任せる
            }
          }}
          className="absolute inset-0 h-full w-full appearance-none opacity-0"
        />
        {value && (
          <button
            type="button"
            aria-label="期限を消す"
            onClick={() => onChange(null)}
            className="absolute top-0 right-0 flex h-full w-11 items-center justify-center"
          >
            <CloseIcon />
          </button>
        )}
      </div>
    </>
  );
}
