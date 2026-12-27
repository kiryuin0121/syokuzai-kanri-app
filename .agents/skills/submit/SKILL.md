---
name: submit
description: 変更をコミットし、検査と見直しをして PR を作る。提出を頼まれた時に使う。
---

見直しと検査は、コミットした物だけを見る。**先にコミットしないと、新しいファイルが見直しから漏れ、検査も素通りする。**

## 提出まで

1. `git status` で、新しいファイルも含めて全部を確かめる。変更したファイルと内容を平易な言葉で示し、秘密の情報や関係のないファイルがないことを確認する。
2. 提出してよいかを聞く。了承を得たら、対象のファイルだけを `git add` し、日本語のメッセージでコミットする。
3. `git fetch` をして、`origin/main` が進んでいれば `git merge origin/main` で取り込む。衝突したら、両方の変更を残す形で直す。どちらを残すか決められない時は聞く。
   ここで `AGENTS.md` の「アプリに関わらない変更」に当たるかを、命令で決める。当たれば、差分を1回読み、`node scripts/ci/check-pr.mjs origin/main` だけを通して、7 に進む。
4. `npm run check` と `node scripts/ci/check-pr.mjs origin/main` を通す。今回の変更と関係のない失敗は、直さずに報告する。
5. `git diff origin/main...HEAD` を対象に、`write-code` の「提出の前の見直し」を行う。続けて、`reviewer` エージェント（`.codex/agents/reviewer.toml`）に見直しを頼む。書いた側の説明や考えは渡さない。指摘を直したら、もう一度だけ頼む。使えない時は、そのことを PR に書く。終わったら `git status` で、見直し役がファイルを変えていないことを確かめる。
6. 直した時は、コミットして 4 に戻る。
7. ブランチを push し、`main` 向けの PR を作る。説明は `--body-file` で渡し、一時ファイルはコミットしない。題名と説明は日本語で書き、相手が日本語以外を使うなら、その言語も並べる。`.github/pull_request_template.md` の見出しをすべて使う。

新しい画面や見た目には、`shot(page, "sp-名前")` の形で、画像を残すテストを足す。変更前後の画像が PR に載る。画面のテストは GitHub が全部動かすので、手元では、急いで確かめたい時だけ動かす。`npm run dev` に対して動かすと、何も変えていなくても失敗することがある（iPhone Duo のテストなど）。手元の失敗だけで直し始めず、GitHub の検査の結果で決める。

## PR を出した後

1. PR を出したのが `kiryuin0121` でなければ、`gh pr merge --auto --merge` で、自動の取り込みを予約する。`kiryuin0121` なら、下の「`kiryuin0121` の PR」に進む。
2. `gh pr checks --watch` で GitHub の検査を待つ（3分から5分ほど）。失敗したら、`gh run view <実行の番号> --log-failed`（番号は `gh pr checks` の URL にある） で原因を調べ、直して同じブランチに push する。検査に通すためだけにテストや規則を弱めない。
3. PR に自動の見直し（Codex）の指摘が付いていれば、`review-feedback` の手順で直す。
4. 承認の依頼は、GitHub が自動で `kiryuin0121` に送る。`gh pr view --json reviewRequests` で届いていることを確かめ、なければ `gh pr edit --add-reviewer kiryuin0121` で頼む。
5. PR の URL と、承認されれば自動で公開されることを伝える。人が連絡し直す必要はない。

## `kiryuin0121` の PR

承認は要らない。マージしてよいと言われたら、ほかの PR と同じ命令で取り込める。**予約すると、検査の合格だけで公開される**ので、聞く前に予約しない。

1. PR に付いた警告（危険な変更）と、変わった画面を示し、マージしてよいかを聞く。データベースの構造を変える時は、先に控えを取るかも聞く（`docs/recovery.ja.md` の 3）。
2. 了承を得たら、`gh pr merge <番号> --auto --merge --match-head-commit <見せたコミット>` を実行する。検査の途中なら、合格した時に取り込まれる。
3. 了承の後に変更を足す時は、先に `gh pr merge <番号> --disable-auto` で予約を外し、もう一度聞く。
