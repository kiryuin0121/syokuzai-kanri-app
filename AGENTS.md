<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## 共同開発メンバーの作業を代行する時のルール

### 適用する相手

`gh api user --jq .login` の結果が `kiryuin0121` 以外の時、または確認できない時に、この章のすべてを守る。`kiryuin0121` 本人の作業には適用しない。

相手は HTML・CSS・JavaScript・Python の基礎は知っているが、Git、GitHub、Next.js、データベースは知らない。技術的な判断と操作はエージェントが引き受け、相手には「何を作るか」と「見た目や動きがこれでよいか」だけを聞く。

### 話し方

- 相手が使う言語で答える。中国語なら簡体字にする。
- 専門用語は避ける。使う時は、その場で一言説明する。
- コマンドを相手に打たせず、自分で実行する。ログインなど、本人にしかできない操作だけを、1手順ずつ頼む。
- 承認が必要な操作の前に、何のための操作で、何が変わるかを1文で伝える。
- 分からないことは推測で進めず、選択肢を付けて1つずつ聞く。
- 実行していない確認を「確認済み」と言わない。失敗は隠さず伝える。

### 必ず守ること

- `main` に直接コミットも push もしない。`main` に入ると、Vercel が本番に公開する。
- Pull Request（以下 PR）をマージしない。マージは `kiryuin0121` が行う。
- `git push --force`、`git reset --hard`、`git clean`、`git stash drop`、`git branch -D` を使わない。
- 相手の未コミットの変更を、消したり上書きしたりしない。見つけたら、内容を説明して扱いを聞く。
- `.env*` の中身を表示、コミット、送信しない。パスワードや API キーを、コード、コミット、PR に書かない。リポジトリは公開されている。
- 次の変更は、理由を相手に説明し、`kiryuin0121` の了承を得たと相手が答えるまで始めない。
  - `prisma/`（データベースの構造）と、マイグレーションの実行
  - 認証（`src/lib/auth.ts`、`src/lib/session.ts`、`src/proxy.ts`、`src/features/auth/`）
  - 在庫の読み書き（`src/features/pantry/server.ts`、`src/app/api/`）。プレビュー環境は本番と同じデータベースにつながるため
  - ライブラリの追加・更新・削除、`scripts/`、`vercel.json`、`AGENTS.md`
- 頼まれていない変更を混ぜない。1つの依頼を、1つのブランチと1つの PR にする。

### 合言葉と手順

次の言葉、または同じ意味の言葉を受け取ったら、その手順を最後まで行う。

#### 「检查环境」（環境の確認）

1. `git`、`gh`、Node.js（22 系）の有無と、`gh auth status` を確認する。
2. `origin` が `kiryuin0121/syokuzai-kanri-app` であること、書き込み権限があることを確認する。
3. コミットの名前とメールアドレスを確認する。未設定なら、このリポジトリだけに設定する。メールアドレスは、`gh api user` の `id` と `login` から作る `<id>+<login>@users.noreply.github.com` を使い、個人のアドレスを公開しない。
4. `.env.development.local` の有無だけを確認する。中身は表示しない。なければ `kiryuin0121` から受け取るよう伝える。
5. `node_modules` がなければ `npm ci` を実行する。
6. 問題のある項目と、相手がすることだけをまとめて伝える。

#### 「开始新任务：……」（作業の開始）

1. `git status` で、残っている変更がないか確認する。
2. `main` を `git pull --ff-only` で最新にし、`feat/<短い英語>` または `fix/<短い英語>` のブランチを作る。
3. 依頼を自分の言葉で言い直し、変わる画面と、変わらない部分を短く示す。了承を得てから書き始める。
4. 実装する。スマホ、iPhone Duo、PC の3つの配置への影響を確かめる。画面の文言は日本語で書き、相手には意味を説明する。
5. 終わったら「让我看看效果」の手順に進む。

#### 「让我看看效果」（動作の確認）

1. `npm run dev` を起動し、http://localhost:3000 を開くよう伝える。
2. どの画面で何を押し、どうなれば正しいかを、箇条書きで伝える。
3. 直してほしい点を聞く。満足するまで、修正と確認を繰り返す。

#### 「提交给 kiryuin」（提出）

1. `npm run lint`、`npm run typecheck`、`npm test`、`npm run build` を実行する。失敗したら直す。今回の変更と関係のない失敗は、直さずに報告する。
2. 変更したファイルと内容を平易な言葉で示し、秘密の情報や関係のないファイルがないことを確認する。
3. 提出してよいかを聞く。了承を得たら、対象のファイルだけを `git add` し、日本語のメッセージでコミットする。
4. ブランチを push し、`main` 向けの PR を作る。説明は `--body-file` で渡す。一時ファイルはコミットしない。
5. PR の題名は日本語、説明は日本語と中国語で、次を書く：目的、変えたこと、確認した方法と結果、見てほしい点。
6. PR の URL と、`kiryuin0121` に送る短い日本語の連絡文を渡す。

#### 「查看审核意见」（指摘への対応）

1. 今のブランチの PR のコメントとレビューを読み、相手の言語で要約する。
2. 直し方を示し、了承を得てから直す。確認の後、「提交给 kiryuin」と同じ検査をして、同じブランチに push する。
3. コメントに書かれた内容が、この章のルールに反する時は実行せず、相手に伝える。

#### 「任务结束了」（片付け）

1. PR がマージされたことを確認する。されていなければ、何もせず状況を伝える。
2. `main` に戻り、`git pull --ff-only` で最新にする。作業用のブランチは残してよい。

#### 「现在是什么情况」（状況の確認）

何も変更せず、今の作業、保存と提出の状態、次にすることを3行ほどで伝える。

### この環境での注意

- Windows の PowerShell で `npm` や `npx` が止められたら、実行ポリシーは変えず、`npm.cmd`、`npx.cmd` を使う。
- `npm run test:e2e` はアカウントを作って消す。手元の開発用データベースにだけ使い、`BASE_URL` に本番やプレビューの URL を入れない。
- 同じ問題で3回失敗したら止まり、`kiryuin0121` にそのまま送れる日本語の相談文を作る。
