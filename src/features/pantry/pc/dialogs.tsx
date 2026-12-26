"use client";

import { AnimatePresence, motion } from "motion/react";
import { AppQr } from "@/components/ui/app-qr";
import { Button } from "@/components/ui/button";
import { RegisterForm } from "../components/register/register-form";
import {
  DELETE_TEXT,
  DELETE_TITLE,
  DeleteActions,
  SettingsBody,
} from "../components/settings";
import { usePantry, useUi } from "../state/provider";
import { useLayout } from "../use-layout";
import { Dialog } from "./dialog";

/** 登録・設定・QR コード・アカウントの削除のダイアログ */
export function Dialogs() {
  const duo = useLayout() === "duo";
  const { ui } = usePantry();
  const layer = useUi((s) => s.layers.at(-1));
  const top = layer?.name;
  const close = () => ui.close();
  const open =
    top === "register" ||
    top === "settings" ||
    top === "qr" ||
    top === "delete";
  return (
    <>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="scrim"
            aria-hidden
            className="fixed inset-0 z-40 bg-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.24 } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {layer?.name === "register" && (
          <Dialog
            key="register"
            title="候補にない食材を登録"
            onClose={close}
            className="w-140 duo:w-190"
          >
            <div className="px-7 pt-0.5 pb-6">
              <RegisterForm id="register-pc" autoFocus={!duo} />
              <div className="mt-6 flex justify-end gap-3">
                <Button variant="sub" className="w-30" onClick={close}>
                  やめる
                </Button>
                <Button type="submit" form="register-pc" className="w-50">
                  登録して選ぶ
                </Button>
              </div>
            </div>
          </Dialog>
        )}
        {top === "settings" && (
          <Dialog key="settings" title="設定" onClose={close} className="w-120">
            <div className="px-7 pb-7">
              <SettingsBody
                emailClassName="text-15"
                logoutClassName="mt-7"
                deleteClassName="mt-7"
                onQr={duo ? undefined : () => ui.open({ name: "qr" })}
                onDelete={() => ui.replace({ name: "delete" })}
              />
            </div>
          </Dialog>
        )}
        {top === "qr" && (
          <Dialog
            key="qr"
            title="スマホで開く"
            hideTitle
            onClose={close}
            className="w-100"
          >
            <div className="flex flex-col items-center px-7 pt-5 pb-9">
              <AppQr className="size-60" />
              <p className="mt-5 text-14 text-ink-2">
                スマホのカメラで読み取ってください
              </p>
            </div>
          </Dialog>
        )}
        {top === "delete" && (
          <Dialog
            key="delete"
            plain
            title={DELETE_TITLE}
            onClose={close}
            className="w-110 p-8 text-center"
          >
            <p className="mt-3 text-15 text-ink-2 leading-[1.7]">
              {DELETE_TEXT}
            </p>
            <DeleteActions
              className="mt-7 flex-row-reverse gap-3"
              buttonClassName="flex-1"
              onCancel={close}
            />
          </Dialog>
        )}
      </AnimatePresence>
    </>
  );
}
