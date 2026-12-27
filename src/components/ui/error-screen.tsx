"use client";

import { useEffect } from "react";
import { Button } from "./button";

/**
 * 想定していない失敗の時に、画面の代わりに出す。
 * 内容が漏れないよう、エラーの中身は画面に出さず、記録だけに残す
 */
export function ErrorScreen({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => void;
}) {
  useEffect(() => {
    // biome-ignore lint/suspicious/noConsole: 想定外の失敗を調べる手がかりを残す
    console.error(error);
  }, [error]);
  return (
    <main
      role="alert"
      className="flex min-h-dvh flex-col items-center justify-center bg-white px-6 text-center"
    >
      <h1 className="font-bold text-20">画面を表示できませんでした</h1>
      <p className="mt-3 text-15 text-ink-2 leading-[1.7]">
        少し待ってから、もう一度読み込んでください。
      </p>
      <Button className="mt-7 w-60" onClick={onRetry}>
        もう一度読み込む
      </Button>
    </main>
  );
}
