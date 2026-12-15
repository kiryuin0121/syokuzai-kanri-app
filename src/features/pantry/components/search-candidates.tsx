"use client";

import { NextIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { usePantry } from "../state/provider";

/** 検索の結果の下に置く、候補を探す行 */
export function SearchCandidates({
  word,
  className,
}: {
  word: string;
  className?: string;
}) {
  const { ui } = usePantry();
  return (
    <button
      type="button"
      onClick={() => ui.open({ name: "add", query: word })}
      className={cn(
        "mt-1 flex min-h-[50px] w-full items-center justify-between gap-4 border-line border-y text-left font-bold transition-colors hover:bg-side",
        className,
      )}
    >
      <span className="min-w-0 truncate">候補から「{word}」を探す</span>
      <NextIcon className="shrink-0 text-ink-2" />
    </button>
  );
}
