import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/features/auth/login-form";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "ログイン" };

export default function Page() {
  return (
    <>
      <Suspense>
        <RedirectIfLoggedIn />
      </Suspense>
      <LoginForm />
    </>
  );
}

async function RedirectIfLoggedIn() {
  if (await getUser()) redirect("/");
  return null;
}
