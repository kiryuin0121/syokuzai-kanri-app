#!/usr/bin/env bash
# 差分を比べる元のコミットを決める。
# main では、「検査」に合格した直近のコミットにする。1つ前とだけ比べると、落ちた変更を、次の変更が来た時に見逃すため。
# 使い方: base.sh <push か pull_request など> <ふつうの比べる元>。見つからない時は、ふつうの元を書いて 1 で終わる
set -uo pipefail
event=$1 base=$2
if [ "$event" != push ]; then echo "$base"; exit 0; fi
for sha in $(git rev-list --first-parent -n 30 "$base"); do
  ok=$(gh api --method GET "repos/$GITHUB_REPOSITORY/commits/$sha/check-runs" -f check_name=検査 \
    --jq '[.check_runs[] | select(.app.slug == "github-actions")] | length > 0 and all(.conclusion == "success")')
  if [ "$ok" = true ]; then echo "$sha"; exit 0; fi
done
echo "::warning::合格した版が見つからないので、1つ前とだけ比べます" >&2
echo "$base"
exit 1
