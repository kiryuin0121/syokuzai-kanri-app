"use client";

import { ErrorScreen } from "@/components/ui/error-screen";
import { APP_NAME } from "@/lib/app";
import { biz } from "./font";
import "./globals.css";

/** いちばん外側の layout が失敗した時。layout の代わりになるので、html と見た目も自分で用意する */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="ja" className={biz.variable}>
      <body className="font-sans antialiased">
        <title>{APP_NAME}</title>
        <ErrorScreen error={error} onRetry={retry} />
      </body>
    </html>
  );
}
