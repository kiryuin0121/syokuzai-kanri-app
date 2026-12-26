"use client";

import { Button } from "@/components/ui/button";
import { RegisterForm } from "../components/register/register-form";
import { usePantry } from "../state/provider";
import { ScreenHeader } from "./screen";

/** 候補にない食材を登録する画面 */
export function RegisterScreen() {
  const { ui } = usePantry();
  return (
    <div className="flex h-full flex-col">
      <ScreenHeader
        title="候補にない食材を登録"
        back="候補"
        onBack={() => ui.close()}
      />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
        <RegisterForm id="register-sp" />
      </div>
      <div className="flex shrink-0 justify-end px-4 pt-3 pb-safe-34">
        <Button type="submit" form="register-sp" className="w-50">
          登録して選ぶ
        </Button>
      </div>
    </div>
  );
}
