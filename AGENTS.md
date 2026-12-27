<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## 作業のルール

だれの作業でも同じように守る。話す言語や説明の細かさなど、1人だけに合わせることは、ここに書かない（その人の PC の `.codex/config.toml` に書く。Git には入れない）。

上の Next.js の更新の案内も、下の「先に了承が必要な変更」に当たる。`kiryuin0121` 以外の相手には、更新するかを聞かず、案内が出たことを `kiryuin0121` に知らせる。

### 話し方

- 相手が使う言語で答える。
- コマンドは自分で実行する。ログインなど、本人にしかできない操作だけを頼む。
- 承認が必要な操作の前に、目的と、何が変わるかを1文で伝える。
- 分からないことは推測で進めず、先に自分で調べる。それでも決められないことだけを、選択肢を付けて聞く。
- 実行していない確認を「確認済み」と言わない。失敗は隠さず伝える。

### 秘密の情報

- `.env*` の中身を表示、コミット、送信しない。パスワードや API キーを、コード、コミット、PR に書かない。リポジトリは公開されている。

### Git と公開

- `main` に直接コミットも push もしない。`main` に入ると、Vercel が本番に公開する。変更はブランチと Pull Request（以下 PR）で出す。
- PR を出したら `gh pr merge --auto --merge` で予約する。検査の合格と承認がそろうと、自動で取り込まれる。予約せずにマージしない。`kiryuin0121` が出した PR は承認が要らず、予約すると検査の合格だけで公開される。必ずマージしてよいかを聞いてから、`submit` の「`kiryuin0121` の PR」に従って予約する。
- GitHub の保護を飛ばさない（`gh pr merge --admin`、保護の設定の変更など）。「検査」は、`kiryuin0121` でも飛ばせない（例外は `docs/recovery.ja.md` の「公開が止まった時」だけ）。
- `git push --force`、`git reset --hard`、`git clean`、`git stash drop`、`git branch -D` を使わない。
- 自分が作っていない未コミットの変更を、消したり上書きしたりしない。見つけたら、内容を説明して扱いを聞く。
- 頼まれていない変更を混ぜない。1つの依頼を、1つのブランチと1つの PR にする。

### 先に `kiryuin0121` の了承が必要な変更

始める前に理由を説明し、了承を得たと確かめる。`kiryuin0121` 本人がその変更を頼んだ時は、それを了承とする。

- データベースの構造（`prisma/`、`prisma.config.ts`）と、マイグレーションの実行
- ログインと権限（`src/lib/auth*.ts`、`src/lib/session.ts`、`src/lib/api.ts`、`src/proxy.ts`、`src/features/auth/`、`src/app/api/`）
- 新しいページと URL（`src/app/`）と、外部のサービスに情報を送る物（アクセス解析など）
- 在庫の保存と同期（`src/lib/prisma.ts`、`src/features/pantry/` の `server.ts`、`schema.ts`、`model.ts`、`state/`。画面の状態だけの `state/ui.ts` は除く）
- ライブラリの追加・更新・削除
- 公開と接続の設定（`vercel.json`、`next.config.ts`、`src/env.ts`、`.gitignore`、`.worktreeinclude`）
- 検査とルール（`.github/`、`.agents/`、`.codex/`、`scripts/`、`AGENTS.md`、`biome.json`、`tsconfig.json`、`playwright.config.ts`、`vitest.config.mts`、`src/__tests__/`）と、今あるテストの変更

PR では、この範囲の変更が、GitHub で自動の警告になる（`scripts/ci/risk.mjs`）。範囲を変える時は、両方を直す。

データベースの構造は、**公開中の1つ前の版でも動く形**だけで変える。列や表を消す時、名前を変える時は、使うのをやめる PR と、消す PR に分ける。

### 品質

- コードを書く前と、提出の前に、`.agents/skills/write-code/SKILL.md` を読んで従う。小さな変更でも省かない（下の「アプリに関わらない変更」を除く）。
- 検査を通すために、規則をゆるめたり、テストを消したり弱めたりしない。`biome-ignore` と「基準の例外」を増やす時、今あるテストを変える時は、理由を `.github/exceptions/<短い英語>.json` に、1件1ファイルで `{ "file": "パス", "reason": "10文字以上の理由" }` の形で書く。
- 提出の前に `npm run check` を通す。ビルドは、PR を出した後に GitHub の検査で確かめる。
- 画面を変えたら、スマホ、iPhone Duo、PC の3つの配置への影響を確かめる。
- 画面の文言は日本語で書く。
- 同じ問題で3回失敗したら止まり、試したことと、分かったことを伝える。

### アプリに関わらない変更

文書、`AGENTS.md`、スキルのように、アプリの動きを変えない物だけを変えた時は、手順を軽くする。感覚で決めず、コミットした後に次の命令で決める。

```bash
git -c core.quotepath=off diff --no-renames --name-only origin/main...HEAD | node scripts/ci/scope.mjs
```

- `code=false` なら、`write-code`、`reviewer`、「基準の見直し」の表、手元の `npm run check`、アプリの起動を省く。代わりに、差分を1回読み、事実、リンク、秘密の情報がないことと、`AGENTS.md`、スキル、マニュアルが互いに矛盾しないことを確かめる。
- `code=true` なら、1行の変更でも、全部の手順を行う。ただし `screen=false` なら、アプリの起動と「動作の確認」は省く。
- GitHub と Vercel も同じ決まりで、関係のない検査とビルドを自動で省く。

### この環境での注意

- プレビュー環境は、本番とは別の、プレビュー専用のデータベースにつながる。
- `npm run test:e2e` はアカウントを作って消す。手元の開発用データベースにだけ使い、`BASE_URL` に本番やプレビューの URL を入れない。
- Windows の PowerShell で `npm` や `npx` が止められたら、実行ポリシーは変えず、`npm.cmd`、`npx.cmd` を使う。

## Code Review Rules

PR を見直す時は、次だけを指摘する。書き方の好みと、自動検査で分かることは指摘しない。指摘は日本語で書く。

- 本人以外のデータを、読めるか変えられる。ログインや入力の確認が抜けている。
- 秘密の情報や、ほかの人の情報が、画面、記録、リポジトリに出る。
- 在庫が消える、二重になる、元に戻せなくなる。通信が切れた時や、2台で同時に使った時も考える。
- DB の変更で、公開中の1つ前の版が動かなくなる。
- テストが、変えた動きを確かめていない。今あるテストや検査を弱めている。
- `.agents/skills/write-code/SKILL.md` の〔確認〕の項目に反している。番号を添える。
- PR の説明にない変更が混ざっている。

## 作業の進め方

相手の言葉から目的を読み取り、対応するスキルを読んで、最後まで行う。

| 目的 | スキル |
|---|---|
| 作る・直す、環境や動作を確かめる | `.agents/skills/start-task/SKILL.md` |
| 提出する | `.agents/skills/submit/SKILL.md` |
| 指摘に対応する | `.agents/skills/review-feedback/SKILL.md` |

提出は、相手がはっきり頼んだ時だけ始める。

作業を終えると言われたら、`gh pr view` で PR がマージされたことを確かめてから、`main` に戻って `git pull --ff-only` で最新にする。マージされていなければ、理由（検査、承認、衝突、指摘のどれか）を伝える。

今の状況を聞かれた時は、何も変更せず、今の作業、保存と提出の状態、開いている PR の検査・承認・衝突・予約の状態、次にすることを短く伝える。
