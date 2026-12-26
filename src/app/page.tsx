import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LAYOUT_COOKIE, LAYOUTS } from "@/features/pantry/layout";
import { PantryApp } from "@/features/pantry/pantry-app";
import { getSnapshot } from "@/features/pantry/server";
import { staticParts } from "@/features/pantry/static-parts";
import { getUser } from "@/lib/session";

export default function Page() {
  return (
    <Suspense fallback={<div aria-busy="true" className="fixed inset-0" />}>
      <Pantry />
    </Suspense>
  );
}

async function Pantry() {
  const user = await getUser();
  if (!user) redirect("/login");
  const [snapshot, agent, last] = await Promise.all([
    getSnapshot(user.id),
    headers().then((h) => h.get("user-agent") ?? ""),
    cookies().then((c) => c.get(LAYOUT_COOKIE)?.value),
  ]);
  return (
    <PantryApp
      key={user.id}
      user={user}
      parts={staticParts}
      initial={snapshot}
      now={Date.now()}
      initialLayout={
        LAYOUTS.find((l) => l === last) ??
        (/Mobi|Android|iPhone|iPad/i.test(agent) ? "sp" : "pc")
      }
    />
  );
}
