#!/usr/bin/env bash
# 本番を確かめ、異常は issue で kiryuin0121 に知らせる。直ったら閉じるので、次の異常もまた知らせられる
set -uo pipefail
stopped="新しい版の公開が止まっています"
broken="本番が正しく動いていません"
log=$(mktemp)
failed=0

find_issue() {
  gh issue list --repo "$GITHUB_REPOSITORY" --state open --search "\"$1\" in:title author:app/github-actions" --json number --jq '.[0].number // empty'
}
resolve() {
  local issue
  issue=$(find_issue "$1")
  [ -z "$issue" ] || gh issue close "$issue" --repo "$GITHUB_REPOSITORY" --comment "直ったことを確かめました。"
}
report() {
  failed=1
  [ -z "$(find_issue "$1")" ] || return 0
  {
    echo "@kiryuin0121 自動の確認で、異常が見つかりました。"
    echo
    echo '```'
    cat "$log"
    echo '```'
    echo
    echo "記録: $GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
    echo
    echo "戻す手順: [docs/recovery.ja.md]($GITHUB_SERVER_URL/$GITHUB_REPOSITORY/blob/main/docs/recovery.ja.md)"
  } | gh issue create --repo "$GITHUB_REPOSITORY" --title "$1" --body-file -
}

# 1. 新しい版が公開されたか（main の検査が終わった時だけ）
if [ "${CONCLUSION:-success}" != success ]; then
  echo "失敗: main の検査が ${CONCLUSION} なので、新しい版を公開していません（${SHA:-}）。利用者には前の版が見えています" > "$log"
  cat "$log"
  report "$stopped"
elif [ -n "${SHA:-}" ] && [ "$SHA" = "$(gh api "repos/$GITHUB_REPOSITORY/commits/main" --jq .sha)" ]; then
  # 続けてマージした時は、最後の版だけを待つ
  # 公開中の版との違いがアプリに関わらなければ、Vercel は公開し直さない
  now=$(curl -sSI -m 20 "$URL/login" | tr -d '\r' | sed -n 's/^x-version: //Ip')
  if [ -n "$now" ] && gh api "repos/$GITHUB_REPOSITORY/compare/$now...$SHA" --jq '.files[] | .filename, (.previous_filename // empty)' | node scripts/ci/scope.mjs skip build; then
    echo "合格: アプリに関わらない変更なので、公開し直さない" > "$log"
    resolve "$stopped"
  elif bash scripts/ci/smoke.sh version "$URL" "$SHA" > "$log" 2>&1; then resolve "$stopped"; else report "$stopped"; fi
  cat "$log"
fi

# 2. 今公開中の版が動いているか。一時的な通信の乱れで騒がないよう、間を空けて3回まで試す
for try in 1 2 3; do
  if bash scripts/ci/smoke.sh pages "$URL" > "$log" 2>&1; then
    cat "$log"
    resolve "$broken"
    exit "$failed"
  fi
  [ "$try" = 3 ] || sleep "${RETRY_WAIT:-60}"
done
cat "$log"
report "$broken"
exit "$failed"
