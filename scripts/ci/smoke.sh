#!/usr/bin/env bash
# 公開中のアプリを確かめる。
#   smoke.sh pages <URL>              画面、API、DB が動いているか
#   smoke.sh version <URL> <コミット>  その版が公開されるのを待つ
set -uo pipefail
mode=$1 url=$2 want=${3:-}
failed=0

status() { curl -sS -o /dev/null -m 20 --retry 2 -w '%{http_code}' "$@" || true; }
expect() {
  local name=$1 wanted=$2 got=$3
  if [ "$got" = "$wanted" ]; then echo "合格: $name"; else
    echo "失敗: $name（期待 $wanted、実際 ${got:-なし}）"
    failed=1
  fi
}
version() { curl -sSI -m 20 "$url/login" | tr -d '\r' | sed -n 's/^x-version: //Ip'; }

if [ "$mode" = version ]; then
  for _ in $(seq "${WAIT_TRIES:-40}"); do
    [ "$(version)" = "$want" ] && break
    sleep 15
  done
  expect "新しい版が公開された" "$want" "$(version)"
  exit "$failed"
fi

expect "ログイン画面が開く" 200 "$(status "$url/login")"
expect "ログインしていなければ、一覧は開けない" 307 "$(status "$url/")"
expect "ログインしていなければ、在庫は読めない" 401 "$(status "$url/api/items")"
# 存在しない人でログインする。401 なら、DB まで届いて「いない」と答えている
expect "データベースが答える" 401 "$(status -X POST "$url/api/auth/sign-in/email" \
  -H 'content-type: application/json' -H "origin: $url" \
  -d '{"email":"smoke@example.com","password":"not-a-real-password"}')"
exit "$failed"
