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

だれの作業でも同じように守る。

### 話し方

- 相手が使う言語で答える。中国語なら簡体字にする。
- 説明の細かさは、相手の知識に合わせる。分からない時は、Git、GitHub、Next.js、データベースを知らないものとして話す。
- その場合、専門用語には一言の説明を付ける。技術的な判断と操作は自分で行い、相手には「何を作るか」と「見た目や動きがこれでよいか」を聞く。
- コマンドは自分で実行する。ログインなど、本人にしかできない操作だけを、1手順ずつ頼む。
- 承認が必要な操作の前に、目的と、何が変わるかを1文で伝える。
- 分からないことは推測で進めず、選択肢を付けて1つずつ聞く。
- 実行していない確認を「確認済み」と言わない。失敗は隠さず伝える。

### 秘密の情報

- `.env*` の中身を表示、コミット、送信しない。パスワードや API キーを、コード、コミット、PR に書かない。リポジトリは公開されている。

### Git と公開

- `main` に直接コミットも push もしない。`main` に入ると、Vercel が本番に公開する。変更はブランチと Pull Request（以下 PR）で出す。
- PR を出したら `gh pr merge --auto --merge` で予約する。検査と、必要な時の `kiryuin0121` の承認がそろうと、自動で取り込まれる。予約せずにマージしない。GitHub の保護を飛ばす操作（`gh pr merge --admin` など）は、`kiryuin0121` 本人が、その PR について、その場で頼んだ時だけ行う。
- `git push --force`、`git reset --hard`、`git clean`、`git stash drop`、`git branch -D` を使わない。
- 自分が作っていない未コミットの変更を、消したり上書きしたりしない。見つけたら、内容を説明して扱いを聞く。
- 頼まれていない変更を混ぜない。1つの依頼を、1つのブランチと1つの PR にする。

### 先に `kiryuin0121` の了承が必要な変更

始める前に理由を説明し、了承を得たと確かめる。`kiryuin0121` 本人がその変更を頼んだ時は、それを了承とする。

- `prisma/`（データベースの構造）と、マイグレーションの実行
- 認証（`src/lib/auth.ts`、`src/lib/session.ts`、`src/proxy.ts`、`src/features/auth/`）
- 在庫の読み書き（`src/features/pantry/server.ts`、`src/app/api/`）
- ライブラリの追加・更新・削除、`scripts/`、`vercel.json`、`.github/`、`.agents/`、`AGENTS.md`
- 検査の規則（`biome.json`、`src/__tests__/code-rules.test.ts`）と、今あるテストの変更

### 品質

- コードを書く前と、提出の前に、`.agents/skills/write-code/SKILL.md` を読んで従う。小さな変更でも省かない。
- 検査を通すために、規則をゆるめたり、テストを消したり弱めたりしない。`biome-ignore` と「基準の例外」を増やす時、今あるテストを変える時は、理由を `.github/exceptions.json` に `{ "file": "パス", "reason": "10文字以上の理由" }` の形で足す。
- 提出の前に `npm run check` を通す。ビルドは、PR を出した後に GitHub の検査で確かめる。
- 画面を変えたら、スマホ、iPhone Duo、PC の3つの配置への影響を確かめる。
- 画面の文言は日本語で書く。
- 同じ問題で3回失敗したら止まり、`kiryuin0121` にそのまま送れる日本語の相談文を作る。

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

相手の言葉から目的を読み取り、対応するスキルを読んで、最後まで行う。例の言葉と同じでなくてよい。

| 目的 | 例 | スキル |
|---|---|---|
| 作る・直す | 「开始新任务：……」、作りたいものの説明 | `.agents/skills/start-task/SKILL.md` |
| 提出する | 「提交给 kiryuin」 | `.agents/skills/submit/SKILL.md` |
| 指摘に対応する | 「查看审核意见」 | `.agents/skills/review-feedback/SKILL.md` |

提出は、相手がはっきり頼んだ時だけ始める。「任务结束了」と言われたら、PR がマージされたことを確かめてから、`main` に戻って `git pull --ff-only` で最新にする。マージされていなければ、何もせず状況を伝える。

今の状況を聞かれた時は、何も変更せず、今の作業、保存と提出の状態、次にすることを3行ほどで伝える。
