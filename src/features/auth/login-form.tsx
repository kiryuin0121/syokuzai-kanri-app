"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MotionConfig, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AppQr } from "@/components/ui/app-qr";
import { Button } from "@/components/ui/button";
import { bareInput, FieldError, fieldBox, Label } from "@/components/ui/field";
import { APP_NAME } from "@/lib/app";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";
import { SPRING, spring } from "@/lib/springs";
import { type Credentials, loginSchema, signUpSchema } from "./schema";

const MODES = [
  { id: "login", label: "ログイン", submit: "ログイン" },
  { id: "signup", label: "新規登録", submit: "登録する" },
] as const;

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "メールアドレスかパスワードが違います",
  USER_ALREADY_EXISTS: "このメールアドレスは登録されています",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "このメールアドレスは登録されています",
};

const messageOf = (error: { code?: string; status: number }) =>
  error.status === 429
    ? "試した回数が多すぎます。少し待ってからやり直してください"
    : (MESSAGES[error.code ?? ""] ??
      "うまくいきませんでした。通信を確かめて、もう一度押してください");

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("login");
  const [visible, setVisible] = useState(false);
  const [done, setDone] = useState(false);
  const signup = mode === "signup";
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<Credentials>({
    resolver: zodResolver(signup ? signUpSchema : loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const submit = handleSubmit(async ({ email, password }) => {
    const { error } = await (signup
      ? authClient.signUp.email({ email, password, name: email })
      : authClient.signIn.email({ email, password })
    ).catch(() => ({ error: { status: 0, code: undefined } }));
    if (error) {
      setError("root", { message: messageOf(error) });
      return;
    }
    setDone(true);
    router.replace("/");
    router.refresh();
  });

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex min-h-dvh justify-center bg-white pc:items-start pc:bg-login">
        <motion.div
          initial={false}
          animate={
            done ? { scale: 1.04, opacity: 0 } : { scale: 1, opacity: 1 }
          }
          transition={spring(0.5)}
          className="w-full max-w-110 px-4 pt-[calc(44px+env(safe-area-inset-top))] pb-10 pc:mt-[min(150px,14vh)] pc:rounded-dialog pc:border pc:border-line pc:bg-white pc:p-10"
        >
          <h1 className="font-bold text-26">{APP_NAME}</h1>
          <div
            role="tablist"
            aria-label="ログインと新規登録"
            className="mt-8 flex border-line border-b"
          >
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                onClick={() => {
                  setMode(m.id);
                  clearErrors();
                }}
                className={cn(
                  "relative -mb-px h-11 flex-1 transition-colors duration-200",
                  mode === m.id ? "font-bold text-ink" : "text-ink-2",
                )}
              >
                {m.label}
                {mode === m.id && (
                  <motion.span
                    layoutId="login-underline"
                    transition={spring(0.38, 0.1)}
                    className="absolute inset-x-0 bottom-0 h-[3px] bg-ink pc:h-0.5"
                  />
                )}
              </button>
            ))}
          </div>

          {/* JS の準備が整う前に送信されても、値が URL に載らないように post にする */}
          <form method="post" onSubmit={submit} noValidate>
            <Label htmlFor="email" className="mt-7 pc:mt-6">
              メールアドレス
            </Label>
            <div className={fieldBox}>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                aria-invalid={!!errors.email}
                aria-describedby="email-error"
                className={bareInput}
                {...register("email")}
              />
            </div>
            <FieldError id="email-error">{errors.email?.message}</FieldError>

            <Label htmlFor="password">パスワード</Label>
            <div className={fieldBox}>
              <input
                id="password"
                type={visible ? "text" : "password"}
                autoComplete={signup ? "new-password" : "current-password"}
                autoCapitalize="none"
                aria-invalid={!!errors.password}
                aria-describedby="password-error"
                className={bareInput}
                {...register("password")}
              />
              <button
                type="button"
                aria-label={visible ? "文字を隠す" : "文字を表示"}
                onClick={() => setVisible((v) => !v)}
                className="-mr-3.5 h-full shrink-0 px-3.5 text-14 text-ink-2"
              >
                {visible ? "隠す" : "表示"}
              </button>
            </div>
            <FieldError id="password-error">
              {errors.password?.message}
            </FieldError>

            <Button
              type="submit"
              className="mt-6 w-full"
              busy={isSubmitting || done}
            >
              <motion.span
                key={mode}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={SPRING.enter}
              >
                {signup ? MODES[1].submit : MODES[0].submit}
              </motion.span>
            </Button>
            <FieldError>{errors.root?.message}</FieldError>
          </form>
        </motion.div>
        <div className="fixed right-8 bottom-8 hidden flex-col items-center gap-2 pc:flex">
          <div className="rounded-tile border border-line bg-white p-3">
            <AppQr className="size-24" />
          </div>
          <p className="text-13 text-ink-2">スマホで開く</p>
        </div>
      </main>
    </MotionConfig>
  );
}
