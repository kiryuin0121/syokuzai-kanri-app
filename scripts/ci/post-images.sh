#!/usr/bin/env bash
# 検査で撮った画面を pr-images ブランチに置き、PR に並べて載せる。
# 画像には写らない危険な変更は、変えたファイルから見つけて、先頭に書く。
# 使い方: post-images.sh <画像のフォルダ> <main か PR の番号> [検査の結果]。GH_TOKEN と GITHUB_REPOSITORY が要る
set -euo pipefail
images=$(realpath "$1") target=$2 conclusion=${3:-success}
ci=$(realpath "$(dirname "$0")")
repo=$GITHUB_REPOSITORY
marker='<!-- 変更前後の画像 -->'
[[ $target =~ ^(main|[0-9]+)$ ]] || exit 1
# 画面に関わらない変更では、画面を撮らない。見比べる元を、空で上書きしない
if [ "$target" = main ] && [ -z "$(find "$images" -name '*.png' -print -quit)" ]; then exit 0; fi
dir=$([ "$target" = main ] && echo main || echo "pr/$target")

work=$(mktemp -d)
cd "$work"
git init -q
# この場だけの設定にして、動かした人の Git の設定は変えない
git config credential.helper ""
git config --add credential.helper "!gh auth git-credential"
git remote add origin "https://github.com/$repo.git"
if git fetch -q --depth 1 origin pr-images; then git checkout -q -b pr-images FETCH_HEAD; else
  git checkout -q --orphan pr-images
  # 画像だけのブランチを、Vercel が公開しようとしないようにする
  echo '{ "git": { "deploymentEnabled": false } }' > vercel.json
fi
rm -rf "$dir" && mkdir -p "$dir"
# PR のコードが作った物なので、名前と中身が画像の物だけを受け取る
find "$images" -type f | while read -r file; do
  name=$(basename "$file")
  [[ $name =~ ^[A-Za-z0-9_-]+(\.before|\.after)?\.png$ ]] || continue
  [ "$(head -c 8 "$file" | od -An -tx1 | tr -d ' \n')" = 89504e470d0a1a0a ] || continue
  cp "$file" "$dir/$name"
done
git add -A
git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
  commit -qm "$dir の画面" --allow-empty
# ほかの PR と同時に置いた時は、取り込んでからもう一度送る
for _ in 1 2 3 4 5; do
  git push -q origin pr-images && break
  git pull -q --rebase origin pr-images
done
[ "$(git ls-remote origin refs/heads/pr-images | cut -f1)" = "$(git rev-parse HEAD)" ]
[ "$target" = main ] && exit 0

# 後から変わらないよう、コミットを指して載せる
base="https://raw.githubusercontent.com/$repo/$(git rev-parse HEAD)/$dir"
# 名前を変えたファイルは、前の名前でも調べる
gh api "repos/$repo/pulls/$target/files" --paginate --jq '.[] | .filename, (.previous_filename // empty)' > files.txt
{
  echo "$marker"
  node "$ci/risk.mjs" < files.txt
  echo
  echo "## 変わった画面"
  echo
  if node "$ci/scope.mjs" skip screen < files.txt; then
    echo "画面に関わらない変更なので、画面のテストと撮影を省きました。"
  elif [ "$conclusion" != success ]; then
    echo "**検査に合格していないので、足りない画像があるかもしれません。まだ承認しないでください。**"
    echo
  fi
  shopt -s nullglob
  files=("$dir"/*.after.png)
  if [ ${#files[@]} -eq 0 ]; then
    [ "$conclusion" != success ] || node "$ci/scope.mjs" skip screen < files.txt || echo "自動で撮った画面には、見た目の変化がありません。撮っていない画面と、画面の外にはみ出した部分は分かりません。"
  else
    echo "| 画面 | 変更前 | 変更後 |"
    echo "|---|---|---|"
    for file in "${files[@]}"; do
      name=$(basename "$file" .after.png)
      before=$([ -f "$dir/$name.before.png" ] && echo "<img src=\"$base/$name.before.png\" width=\"300\">" || echo "（新しい画面）")
      echo "| $name | $before | <img src=\"$base/$name.after.png\" width=\"300\"> |"
    done
  fi
  if ! node "$ci/scope.mjs" skip screen < files.txt; then
    echo
    echo "動きと押しやすさは、画像では分かりません。Vercel のコメントにあるプレビューを開き、触って確かめてください。"
  fi
} > body.md
old=$(gh api "repos/$repo/issues/$target/comments" --paginate --jq ".[] | select(.user.login == \"github-actions[bot]\" and (.body | startswith(\"$marker\"))) | .id" | head -1)
if [ -n "$old" ]; then gh api -X PATCH "repos/$repo/issues/comments/$old" -F body=@body.md --silent; else
  gh api "repos/$repo/issues/$target/comments" -F body=@body.md --silent
fi
