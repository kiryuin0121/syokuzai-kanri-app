"use client";

import { useState } from "react";
import { Button, Spinner, TextButton } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { NextIcon } from "@/components/ui/icons";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";
import { syncedLabel } from "../date";
import { usePantry } from "../state/provider";

const heading = "mt-6 mb-1.5 text-13 text-ink-2";
const row =
  "flex min-h-12.5 w-full items-center justify-between gap-4 border-line border-y text-left";

/** ログイン画面へ戻る。ページごと読み込み直し、在庫を端末のメモリに残さない */
function useLeave() {
  const { outbox } = usePantry();
  return () => {
    outbox.clear();
    window.location.replace("/login");
  };
}

export function SettingsBody({
  emailClassName,
  logoutClassName,
  deleteClassName,
  onQr,
  onDelete,
}: {
  emailClassName?: string;
  logoutClassName?: string;
  deleteClassName?: string;
  /** 渡すと、QR コードの行を出す */
  onQr?: () => void;
  onDelete: () => void;
}) {
  const { email, outbox, syncedAt, now } = usePantry();
  const leave = useLeave();
  const [status, setStatus] = useState<"idle" | "syncing" | "failed">("idle");
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string>();

  return (
    <>
      <h3 className={heading}>アカウント</h3>
      <div className={row}>
        <span className="shrink-0">メールアドレス</span>
        <span className={cn("min-w-0 truncate text-ink-2", emailClassName)}>
          {email}
        </span>
      </div>
      <h3 className={heading}>同期</h3>
      <button
        type="button"
        disabled={status === "syncing"}
        onClick={async () => {
          setStatus("syncing");
          setStatus((await outbox.sync()) ? "idle" : "failed");
        }}
        className={cn(row, "transition-colors hover:bg-side")}
      >
        今すぐ同期
        <span role="status" className="text-14 text-ink-2">
          {status === "syncing" ? (
            <Spinner label="同期中" />
          ) : status === "failed" ? (
            "同期できません"
          ) : (
            syncedLabel(syncedAt, Math.max(now, syncedAt))
          )}
        </span>
      </button>
      {onQr && (
        <>
          <h3 className={heading}>スマホで開く</h3>
          <button
            type="button"
            onClick={onQr}
            className={cn(row, "transition-colors hover:bg-side")}
          >
            QR コードを表示
            <NextIcon className="text-ink-2" />
          </button>
        </>
      )}
      <Button
        className={cn("w-full", logoutClassName)}
        busy={leaving}
        onClick={async () => {
          setLeaving(true);
          setError(undefined);
          // 送っていない操作があれば、送ってからログアウトする
          const synced =
            !outbox.store.getState().ops.length || (await outbox.sync());
          const out = synced && !(await authClient.signOut()).error;
          if (out) return leave();
          setLeaving(false);
          setError("ログアウトできませんでした。通信を確かめてください");
        }}
      >
        ログアウト
      </Button>
      <FieldError>{error}</FieldError>
      <div className={cn("text-center", deleteClassName)}>
        <TextButton
          className="font-bold text-16 text-red no-underline"
          onClick={onDelete}
        >
          アカウントを削除
        </TextButton>
      </div>
    </>
  );
}

/** アカウントの削除の確認のボタン。並べ方は className で渡す */
export function DeleteActions({
  className,
  buttonClassName,
  onCancel,
}: {
  className: string;
  buttonClassName: string;
  onCancel: () => void;
}) {
  const leave = useLeave();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  return (
    <>
      <div className={cn("flex", className)}>
        <Button
          variant="danger"
          className={buttonClassName}
          busy={busy}
          onClick={async () => {
            setBusy(true);
            setError(undefined);
            const { error } = await authClient.deleteUser();
            if (!error) return leave();
            setBusy(false);
            setError("削除できませんでした。通信を確かめてください");
          }}
        >
          削除する
        </Button>
        <Button
          variant="sub"
          className={buttonClassName}
          disabled={busy}
          onClick={onCancel}
        >
          やめる
        </Button>
      </div>
      <FieldError>{error}</FieldError>
    </>
  );
}

export const DELETE_TITLE = "アカウントを削除しますか？";
export const DELETE_TEXT = (
  <>
    在庫の一覧と、登録した食材がすべて消えます。
    <br />
    スマホと PC の両方から消え、元に戻せません。
  </>
);
