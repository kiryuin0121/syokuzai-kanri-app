"use client";

import { Controller, useFormState, useWatch } from "react-hook-form";
import { bareInput, FieldError, fieldBox, Label } from "@/components/ui/field";
import { DownIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { isPlace, PLACES, placeKey } from "../../catalog";
import { usePantry } from "../../state/provider";
import { DueField } from "../due-field";
import { StateOptions } from "../state-options";
import { IconField } from "./icon-field";
import { useRegisterDraft } from "./register-draft";
import { SimilarNotice } from "./similar-notice";

/** 候補にない食材の登録。登録した品は、選んだ食材に入れて候補の画面へ戻る */
export function RegisterForm({
  id,
  autoFocus,
}: {
  id: string;
  /** 開いたらすぐ名前を打てるようにする */
  autoFocus?: boolean;
}) {
  const { ui } = usePantry();
  const { control, register, handleSubmit } = useRegisterDraft();
  const { errors } = useFormState({ control });
  const [name, icon, place] = useWatch({
    control,
    name: ["name", "icon", "place"],
  });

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
            autoFocus={autoFocus}
            aria-invalid={!!errors.name}
            aria-describedby={`${id}-name-error`}
            className={bareInput}
            {...register("name")}
          />
        </div>
        <FieldError id={`${id}-name-error`}>{errors.name?.message}</FieldError>

        <SimilarNotice name={name} />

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

        <Controller
          control={control}
          name="icon"
          render={({ field }) => (
            <IconField
              name={name}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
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
