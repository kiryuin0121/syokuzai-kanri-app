"use client";

import { MotionConfig } from "motion/react";
import { useLayoutEffect } from "react";
import { RegisterDraft } from "./components/register/register-draft";
import type { Layout } from "./layout";
import { PcApp } from "./pc/pc-app";
import type { Snapshot } from "./schema";
import { SpApp } from "./sp/sp-app";
import { PantryProvider, usePantry } from "./state/provider";
import { LayoutProvider, useLayout } from "./use-layout";

/**
 * 在庫の画面の全体。ここから下は、すべてブラウザで動かす。
 *
 * Next.js は "use client" の範囲を小さくすることを勧めているが、この画面では分けない。
 * 操作した結果を通信を待たずに見せるため、一覧も数も分類も、ブラウザが持つ在庫から描き直す。
 * 配置も、端末の開閉に合わせてブラウザで切り替える。操作と関係なく描けるのは、文だけになる。
 * はじめの在庫はサーバーで取って渡すので、開いた時は在庫の入った画面がすぐ出る
 */
export function PantryApp({
  user,
  initial,
  now,
  initialLayout,
}: {
  user: { id: string; email: string };
  initial: Snapshot;
  now: number;
  initialLayout: Layout;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <LayoutProvider initial={initialLayout}>
        <PantryProvider user={user} initial={initial} now={now}>
          <RegisterDraft>
            <Screens />
          </RegisterDraft>
        </PantryProvider>
      </LayoutProvider>
    </MotionConfig>
  );
}

function Screens() {
  const { ui } = usePantry();
  const layout = useLayout();
  // PC の配置で検索している時に端末を閉じたら、SP の検索の画面に移す
  useLayoutEffect(() => {
    if (layout === "sp") ui.showSearch();
  }, [layout, ui]);
  return layout === "sp" ? <SpApp /> : <PcApp />;
}
