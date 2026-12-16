import { useState } from "react";
import { usePantry } from "./provider";

/** useState と同じ。端末の開閉や回転で配置が変わっても、値を引き継ぐ */
export function useKept<T>(name: string, initial: T) {
  const { kept } = usePantry().ui;
  const [value, setValue] = useState(() =>
    kept.has(name) ? (kept.get(name) as T) : initial,
  );
  const set = (next: T) => {
    kept.set(name, next);
    setValue(next);
  };
  return [value, set] as const;
}
