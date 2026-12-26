"use client";

import { ErrorScreen } from "@/components/ui/error-screen";

/** 画面の読み込みや描画に失敗した時 */
export default function PageError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <ErrorScreen error={error} onRetry={retry} />;
}
