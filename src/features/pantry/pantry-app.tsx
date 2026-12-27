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
