import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PantryApp } from "@/features/pantry/pantry-app";
import { getSnapshot } from "@/features/pantry/server";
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
  const [snapshot, agent] = await Promise.all([
    getSnapshot(user.id),
    headers().then((h) => h.get("user-agent") ?? ""),
  ]);
  return (
    <PantryApp
      key={user.id}
      user={user}
      initial={snapshot}
      now={Date.now()}
      initialPc={!/Mobi|Android|iPhone|iPad/i.test(agent)}
    />
  );
}
