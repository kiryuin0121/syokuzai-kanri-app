"use client";

import { QRCodeSVG } from "qrcode.react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";

const subscribe = () => () => {};

/** このアプリをスマホで開くための QR コード */
export function AppQr({ className }: { className?: string }) {
  const origin = useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => null,
  );
  return (
    <div className={cn("shrink-0", className)}>
      {origin && (
        <QRCodeSVG
          value={origin}
          title="スマホで開くための QR コード"
          fgColor="var(--color-ink)"
          className="size-full"
        />
      )}
    </div>
  );
}
