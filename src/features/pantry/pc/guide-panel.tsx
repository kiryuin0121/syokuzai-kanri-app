"use client";

import { QRCodeSVG } from "qrcode.react";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** 何も選んでいない時の右の欄。使い方と、スマホで開くための QR コードを出す */
export function GuidePanel({ buying }: { buying: boolean }) {
  const origin = useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => null,
  );
  return (
    <div className="flex min-h-full flex-col justify-between gap-6">
      <p className="text-14 text-ink-2 leading-[1.7]">
        {buying
          ? "買った食材を押すと「ある」に変わります。"
          : "食材を押すと、ここで状態と期限を変えられます。"}
      </p>
      <div className="flex items-center justify-end gap-4">
        <p className="text-right text-13 text-ink-2 leading-[1.6]">
          スマホで開く
        </p>
        <div className="size-24 shrink-0">
          {origin && (
            <QRCodeSVG
              value={origin}
              title="スマホで開くための QR コード"
              fgColor="#222222"
              className="size-full"
            />
          )}
        </div>
      </div>
    </div>
  );
}
