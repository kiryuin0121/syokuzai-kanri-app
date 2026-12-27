#!/usr/bin/env bash
# main の画面と見比べ、変わった物だけを before と after の組で残す。
# 使い方: compare-shots.sh <撮った画面> <出力先> <動かしたきっかけ（push など）>
set -euo pipefail
shots=$1 out=$2 event=$3
mkdir -p "$out"
[ -d "$shots" ] || exit 0

# main では、次に見比べるための元として、すべて残す
if [ "$event" != pull_request ]; then
  cp "$shots"/*.png "$out"/
  exit 0
fi

# 画像は、画像だけを置くブランチにある。まだなければ、見比べない
git fetch -q --depth 1 "https://github.com/$GITHUB_REPOSITORY.git" pr-images || exit 0
command -v compare >/dev/null || { sudo apt-get update -qq && sudo apt-get install -yqq imagemagick >/dev/null; }

for after in "$shots"/*.png; do
  name=$(basename "$after" .png)
  if ! git show "FETCH_HEAD:main/$name.png" > /tmp/before.png 2>/dev/null; then
    cp "$after" "$out/$name.after.png"
    continue
  fi
  # 文字の縁などの、目に見えない差は数えない
  changed=$(compare -metric AE -fuzz 3% /tmp/before.png "$after" null: 2>&1 || true)
  changed=${changed%% *}
  if ! [[ $changed =~ ^[0-9]+$ ]] || [ "$changed" -gt 40 ]; then
    cp /tmp/before.png "$out/$name.before.png"
    cp "$after" "$out/$name.after.png"
  fi
done
ls "$out"
