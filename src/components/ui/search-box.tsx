import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { bareInput, fieldBox } from "./field";
import { CloseIcon, SearchIcon } from "./icons";

/** 検索欄。clearable なら、語がある間は消すボタンを出す */
export function SearchBox({
  label,
  value,
  onChange,
  clearable,
  className,
  inputClassName,
  ...input
}: Omit<ComponentProps<"input">, "value" | "onChange"> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  clearable?: boolean;
  inputClassName?: string;
}) {
  return (
    <div className={cn(fieldBox, className)}>
      <SearchIcon className="shrink-0" />
      <input
        type="text"
        autoComplete="off"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(bareInput, inputClassName)}
        {...input}
      />
      {clearable && value && (
        <button
          type="button"
          aria-label="検索をやめる"
          onClick={() => onChange("")}
          className="-mr-2.5 flex size-7.5 pointer-coarse:size-11 shrink-0 items-center justify-center rounded-lg hover:bg-hover"
        >
          <CloseIcon />
        </button>
      )}
    </div>
  );
}
