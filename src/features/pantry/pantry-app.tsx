"use client";

import { MotionConfig } from "motion/react";
import { PcApp } from "./pc/pc-app";
import type { Snapshot } from "./schema";
import { SpApp } from "./sp/sp-app";
import { PantryProvider } from "./state/provider";
import { useIsPc, ViewportProvider } from "./use-is-pc";

export function PantryApp({
  user,
  initial,
  now,
  initialPc,
}: {
  user: { id: string; email: string };
  initial: Snapshot;
  now: number;
  initialPc: boolean;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <ViewportProvider initialPc={initialPc}>
        <PantryProvider user={user} initial={initial} now={now}>
          <Layout />
        </PantryProvider>
      </ViewportProvider>
    </MotionConfig>
  );
}

function Layout() {
  return useIsPc() ? <PcApp /> : <SpApp />;
}
