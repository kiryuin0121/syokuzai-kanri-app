---
name: submit
description: 変更を検査し、コミットして PR を作る。「提交给 kiryuin」「提出して」と言われた時に使う。
---

1. `write-code` の「提出の前の見直し」を行ってから、`npm run check` を実行する。失敗したら直す。今回の変更と関係のない失敗は、直さずに報告する。
2. 画面や在庫の動きを変えた時は、`npm run test:e2e` も実行する。`BASE_URL` は指定しない。
3. 変更したファイルと内容を平易な言葉で示し、秘密の情報や関係のないファイルがないことを確認する。
4. 提出してよいかを聞く。了承を得たら、対象のファイルだけを `git add` し、日本語のメッセージでコミットする。
5. `git fetch` で確かめ、`origin/main` が進んでいれば取り込み（`git merge origin/main`）、`npm run check` をもう一度通す。
6. ブランチを push し、`main` 向けの PR を作る。説明は `--body-file` で渡す。一時ファイルはコミットしない。
7. PR の題名は日本語、説明は日本語で書く。相手が日本語以外を使うなら、その言語も並べる。`.github/pull_request_template.md` の見出しをすべて使い、「基準の見直し」には見直しの表を載せる。
8. `gh pr checks --watch` で GitHub の検査を待つ。失敗したら、原因を直して同じブランチに push する。
9. PR の URL と、`kiryuin0121` に送る短い日本語の連絡文を渡す。
