---
name: submit
description: 変更を検査し、コミットして PR を作る。「提交给 kiryuin」「提出して」と言われた時に使う。
---

1. `write-code` の「提出の前の見直し」を行う。続けて、`reviewer` エージェント（`.codex/agents/reviewer.toml`）に差分の見直しを頼む。書いた側の説明や考えは渡さない。指摘は直し、もう一度頼んで「指摘なし」になるまで繰り返す（3回まで）。使えない時は、飛ばさずに、そのことを PR に書く。その後、`npm run check` を実行する。コミットした後に `node scripts/ci/check-pr.mjs origin/main` も通す。失敗したら直す。今回の変更と関係のない失敗は、直さずに報告する。
2. 画面のテストは、PR を出した後に GitHub が全部動かす。急いで確かめたい時だけ、手元で `npm run test:e2e` を使う。新しい画面や見た目には、`shot(page, "sp-名前")` の形で、画像を残すテストを足す。変更前後の画像が PR に載る。
3. 変更したファイルと内容を平易な言葉で示し、秘密の情報や関係のないファイルがないことを確認する。
4. 提出してよいかを聞く。了承を得たら、対象のファイルだけを `git add` し、日本語のメッセージでコミットする。
5. `git fetch` で確かめ、`origin/main` が進んでいれば取り込み（`git merge origin/main`）、`npm run check` をもう一度通す。
6. ブランチを push し、`main` 向けの PR を作る。説明は `--body-file` で渡す。一時ファイルはコミットしない。
7. PR の題名は日本語、説明は日本語で書く。相手が日本語以外を使うなら、その言語も並べる。`.github/pull_request_template.md` の見出しをすべて使い、「基準の見直し」には見直しの表を載せる。
8. `gh pr merge --auto --merge` で、自動の取り込みを予約する。
9. `gh pr checks --watch` で GitHub の検査を待つ。失敗したら、`gh run view --log-failed` で原因を調べ、直して同じブランチに push する。検査に通すためだけにテストや規則を弱めない。
10. PR に付いた Codex の指摘も読み、`review-feedback` の手順で直す。直したら、その会話を解決済みにする。
11. PR の URL と、承認を頼む短い日本語の連絡文を渡す。頼む相手は `kiryuin0121`。変えたのが `.github/CODEOWNERS` に持ち主のないファイルだけなら、ほかのメンバーでもよい。承認されると、自動で取り込まれて公開されることも伝える。
