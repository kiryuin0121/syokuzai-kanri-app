#!/usr/bin/env bash
# 本番を確かめ、異常は issue で kiryuin0121 に知らせる。直ったら閉じる
set -uo pipefail
title="本番に異常があります"
log=$(mktemp)
ok=1

if [ "${CONCLUSION:-success}" = failure ]; then
  echo "失敗: main の検査に落ちたので、新しい版の公開を止めています（${SHA:-}）" > "$log"
  bash scripts/ci/smoke.sh "$URL" >> "$log" 2>&1
  ok=0
else
  # 続けてマージした時は、最後の版だけを待つ
  want=${SHA:-}
  [ "$want" = "$(gh api "repos/$GITHUB_REPOSITORY/commits/main" --jq .sha)" ] || want=
  bash scripts/ci/smoke.sh "$URL" "$want" > "$log" 2>&1 || ok=0
fi
cat "$log"

issue=$(gh issue list --repo "$GITHUB_REPOSITORY" --state open --search "\"$title\" in:title author:app/github-actions" --json number --jq '.[0].number // empty')
if [ "$ok" = 1 ]; then
  # 検査に落ちて止まっている間は、今の版が動いていても閉じない
  if [ -n "$issue" ] && [ -n "${want:-}" ]; then
    gh issue close "$issue" --repo "$GITHUB_REPOSITORY" --comment "新しい版が公開され、正常に動いています。"
  fi
  exit 0
fi
if [ -z "$issue" ]; then
  {
    echo "@kiryuin0121 自動の確認で、異常が見つかりました。"
    echo
    echo '```'
    cat "$log"
    echo '```'
    echo
    echo "記録: $GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
    echo
    echo "前の版に戻す手順: [docs/recovery.ja.md]($GITHUB_SERVER_URL/$GITHUB_REPOSITORY/blob/main/docs/recovery.ja.md)"
  } | gh issue create --repo "$GITHUB_REPOSITORY" --title "$title" --body-file -
fi
exit 1
