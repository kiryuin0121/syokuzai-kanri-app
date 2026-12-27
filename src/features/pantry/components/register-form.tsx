"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { TextButton } from "@/components/ui/button";
import { bareInput, FieldError, fieldBox, Label } from "@/components/ui/field";
import { frame, frameSelected } from "@/components/ui/frame";
import { DownIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/springs";
import { CATALOG_BY_ID, ICONS, isPlace, PLACES, placeKey } from "../catalog";
import { similarCandidate } from "../model";
import { nameSchema, STATES } from "../schema";
import { usePantry } from "../state/provider";
import { DueField } from "./due-field";
import { FoodImage } from "./food-image";
import { StateOptions } from "./state-options";

const schema = z.object({
  name: nameSchema,
  place: z.string().min(1, "分類を選んでください"),
  icon: z.string().nullable(),
  state: z.enum(STATES),
  due: z.iso.date().nullable(),
});
type Values = z.infer<typeof schema>;

/** 候補にない食材の登録。登録した品は、選んだ食材に入れて候補の画面へ戻る */
export function RegisterForm({
  id,
  place: initialPlace = "",
  pc,
}: {
  id: string;
  /** はじめに選んでおく分類（placeKey の値） */
  place?: string;
  pc?: boolean;
}) {
  const { ui, snapshot } = usePantry();
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: (ui.kept.get("register") as Values | undefined) ?? {
      name: "",
      place: initialPlace,
      icon: null,
      state: "aru",
      due: null,
    },
  });
  const values = useWatch({ control }) as Values;
  const { name, icon, place } = values;
  // 端末の開閉で配置が変わっても、入力を引き継ぐ
  useEffect(() => {
    ui.kept.set("register", values);
  }, [ui, values]);
  const [picking, setPicking] = useState(false);

  const similar = similarCandidate(
    name,
    new Set(snapshot.items.map((i) => i.candidateId)),
  );

  const submit = handleSubmit((v) => {
    const [category, subcategory] = v.place.split("\n");
    const at = { category, subcategory: subcategory || null };
    if (!isPlace(at)) return;
    ui.addDraft({
      ...at,
      id: crypto.randomUUID(),
      candidateId: null,
      name: v.name,
      icon: v.icon,
      state: v.state,
      due: v.due,
      createdAt: new Date().toISOString(),
    });
    ui.close();
  });

  return (
    <form
      id={id}
      onSubmit={submit}
      noValidate
      className="duo:grid short:grid duo:grid-cols-2 short:grid-cols-2 duo:gap-x-8 short:gap-x-6"
    >
      <div className="min-w-0">
        <Label htmlFor={`${id}-name`}>名前</Label>
        <div className={fieldBox}>
          <input
            id={`${id}-name`}
            type="text"
            autoComplete="off"
            // biome-ignore lint/a11y/noAutofocus: 開いたらすぐ名前を打つ画面
            autoFocus={pc}
            aria-invalid={!!errors.name}
            aria-describedby={`${id}-name-error`}
            className={bareInput}
            {...register("name")}
          />
        </div>
        <FieldError id={`${id}-name-error`}>{errors.name?.message}</FieldError>

        <AnimatePresence initial={false}>
          {similar && (
            <motion.div
              key={similar.id}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={SPRING.move}
              className="overflow-hidden"
            >
              <div className="mt-2 flex items-center gap-3 rounded-input border border-line bg-side px-3 py-2.5">
                <FoodImage icon={similar.icon} name={similar.name} size={32} />
                <div>
                  <p className="mb-[3px] text-12 text-ink-2">候補にあります</p>
                  <p>{similar.name}</p>
                </div>
                <TextButton
                  className="ml-auto font-bold"
                  onClick={() => {
                    if (!ui.store.getState().picks.includes(similar.id)) {
                      ui.togglePick(similar.id);
                    }
                    ui.close();
                  }}
                >
                  {similar.name}を選ぶ
                </TextButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <Label htmlFor={`${id}-place`}>分類</Label>
        <div className={fieldBox}>
          <select
            id={`${id}-place`}
            aria-invalid={!!errors.place}
            aria-describedby={`${id}-place-error`}
            className={cn(bareInput, "pr-6", !place && "text-ink-2")}
            {...register("place")}
          >
            <option value="" disabled>
              選んでください
            </option>
            {PLACES.map((p) => (
              <option key={placeKey(p)} value={placeKey(p)}>
                {p.label}
              </option>
            ))}
          </select>
          <DownIcon className="pointer-events-none absolute right-3.5" />
        </div>
        <FieldError id={`${id}-place-error`}>
          {errors.place?.message}
        </FieldError>

        <p className="mt-4.5 mb-2 font-bold text-14">絵</p>
        <div className="flex items-center gap-3.5">
          <motion.span
            key={icon ?? [...name.trim()][0] ?? ""}
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={SPRING.pop}
          >
            <FoodImage icon={icon} name={name} size={52} />
          </motion.span>
          <TextButton
            aria-expanded={picking}
            onClick={() => setPicking((v) => !v)}
          >
            {picking ? "閉じる" : "変える"}
          </TextButton>
        </div>
        <AnimatePresence initial={false}>
          {picking && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={SPRING.move}
              className="overflow-hidden"
            >
              <ul className="mt-2.5 grid max-h-46 grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1.5 overflow-y-auto overscroll-contain rounded-input border border-line p-2">
                {[null, ...ICONS].map((v) => (
                  <li key={v ?? "initial"}>
                    <button
                      type="button"
                      aria-pressed={icon === v}
                      aria-label={
                        v ? `${CATALOG_BY_ID.get(v)?.name}の絵` : "名前の頭文字"
                      }
                      onClick={() => {
                        setValue("icon", v);
                        setPicking(false);
                      }}
                      className={cn(
                        "flex aspect-square w-full items-center justify-center rounded-tile",
                        frame,
                        icon === v
                          ? frameSelected
                          : "outline-transparent hover:outline-control",
                      )}
                    >
                      <FoodImage icon={v} name={name} size={36} />
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="min-w-0">
        <p className="mt-4.5 mb-2 font-bold text-14">最初の状態</p>
        <Controller
          control={control}
          name="state"
          render={({ field }) => (
            <StateOptions
              label="最初の状態"
              value={field.value}
              onChange={field.onChange}
              food={{ icon, name }}
            />
          )}
        />
        <Controller
          control={control}
          name="due"
          render={({ field }) => (
            <DueField value={field.value} onChange={field.onChange} />
          )}
        />
      </div>
    </form>
  );
}
