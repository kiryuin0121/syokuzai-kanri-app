"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createContext, type ReactNode, use } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import { z } from "zod";
import { nameSchema, STATES } from "../../schema";
import { usePantry } from "../../state/provider";

const schema = z.object({
  name: nameSchema,
  place: z.string().min(1, "分類を選んでください"),
  icon: z.string().nullable(),
  state: z.enum(STATES),
  due: z.iso.date().nullable(),
});
type Values = z.infer<typeof schema>;

const EMPTY: Values = {
  name: "",
  place: "",
  icon: null,
  state: "aru",
  due: null,
};

const DraftContext = createContext<UseFormReturn<Values> | null>(null);

/** 登録の入力の途中の値を持つ。配置の切り替えより上に置き、端末を開閉しても入力を残す */
export function RegisterDraft({ children }: { children: ReactNode }) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });
  return <DraftContext value={form}>{children}</DraftContext>;
}

export function useRegisterDraft() {
  const form = use(DraftContext);
  if (!form) throw new Error("RegisterDraft の中で使ってください");
  return form;
}

/** 前の入力を消して、登録の画面を開く。place は、はじめに選んでおく分類（placeKey の値） */
export function useOpenRegister() {
  const { ui } = usePantry();
  const { reset } = useRegisterDraft();
  return (place = "") => {
    reset({ ...EMPTY, place });
    ui.open({ name: "register" });
  };
}
