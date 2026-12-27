# 食材管理アプリ

家の食材を「ある・少ない・ない」の3つの状態で管理し、売り場で買うものがすぐ分かる Web アプリです。同じアカウントでログインすれば、場所や端末を問わず冷蔵庫の食材を管理することができます。

### https://syokuzai-kanri-app.vercel.app

## 目次

- [機能一覧](#機能一覧)
- [使用技術](#使用技術)
- [技術選定について](#技術選定について)
  - [React / Next.js](#react--nextjs)
  - [Neon / Prisma / Better Auth](#neon--prisma--better-auth)
  - [Tailwind CSS / Motion](#tailwind-css--motion)
  - [TanStack Query / Zustand](#tanstack-query--zustand)
- [AI エージェントを使った共同開発の仕組み](#ai-エージェントを使った共同開発の仕組み)
- [プロジェクトの実行方法](#プロジェクトの実行方法)
- [ディレクトリ構成](#ディレクトリ構成)

## 機能一覧

- 食材の状態と期限の記録、一覧から外す操作と、その取り消し
- 買うもの・期限が近い品（3日以内）の表示
- 283品の候補からの追加と、候補にない食材の登録。小分類ごとの「＋」からも開けます
- 在庫と候補の検索
- 複数の品の状態をまとめて変える・一覧から外す
- 左右のスワイプでの分類の切り替え（スマホ）
- iPhone Duo の開閉や画面の回転をしても、見ていた位置と入力の途中の内容を引き継ぐ
- 一覧の同期（先頭で、スマホは下へ引っ張る、PC は上へスクロールする）。前の読み込みから10秒以内は通信せず、最新の状態であることだけを伝えます
- 一覧・買うもの・候補の連続選択（スマホは長押ししてなぞる、PC は長押しか Shift を押しながらドラッグ）
- スマホで開くための QR コード（PC のログイン画面と設定）
- 通信できない間の変更を端末にため、つながった時に送る

## 使用技術

<table width="100%">
<thead>
<tr><th align="center" width="28%" style="text-align: center; border-right: 1px solid rgba(128, 128, 128, 0.6)">役割</th><th align="center" width="2000" style="text-align: center">技術</th></tr>
</thead>
<tbody>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">言語・フレームワーク</td><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/nextdotjs-dark.svg"><img src="docs/icons/nextdotjs.svg" width="16" height="16" alt=""></picture> <a href="https://nextjs.org/">Next.js 16</a>（<a href="https://nextjs.org/docs/app">App Router</a>、<a href="https://nextjs.org/docs/app/getting-started/cache-components">Cache Components</a>、<a href="https://react.dev/learn/react-compiler">React Compiler</a>）<br><img src="docs/icons/react.svg" width="16" height="16" alt=""> <a href="https://react.dev/">React 19</a><br><img src="docs/icons/typescript.svg" width="16" height="16" alt=""> <a href="https://www.typescriptlang.org/">TypeScript</a></td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">スタイリングとアニメーション</td><td><img src="docs/icons/tailwindcss.svg" width="16" height="16" alt=""> <a href="https://tailwindcss.com/">Tailwind CSS 4</a><br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/radixui-dark.svg"><img src="docs/icons/radixui.svg" width="16" height="16" alt=""></picture> <a href="https://www.radix-ui.com/">Radix UI</a>（ダイアログ）<br><img src="docs/icons/motion.png" width="16" height="16" alt=""> <a href="https://motion.dev/">Motion</a>（アニメーション）</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">状態管理</td><td><img src="docs/icons/zustand.png" width="16" height="16" alt=""> <a href="https://zustand.docs.pmnd.rs/">Zustand</a>（画面の状態、送信待ちの操作）<br><img src="docs/icons/reactquery.svg" width="16" height="16" alt=""> <a href="https://tanstack.com/query/latest">TanStack Query</a>（サーバーのデータ）</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">フォームとバリデーション</td><td><img src="docs/icons/reacthookform.svg" width="16" height="16" alt=""> <a href="https://react-hook-form.com/">React Hook Form</a><br><img src="docs/icons/zod.svg" width="16" height="16" alt=""> <a href="https://zod.dev/">Zod</a></td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">認証</td><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/betterauth-dark.svg"><img src="docs/icons/betterauth.svg" width="16" height="16" alt=""></picture> <a href="https://better-auth.com/">Better Auth</a>（メールアドレスとパスワード）</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">データベース</td><td><img src="docs/icons/neon.svg" width="16" height="16" alt=""> <a href="https://neon.com/">Neon</a>（<img src="docs/icons/postgresql.svg" width="16" height="16" alt=""> <a href="https://www.postgresql.org/">PostgreSQL</a>）<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/prisma-dark.svg"><img src="docs/icons/prisma.svg" width="16" height="16" alt=""></picture> <a href="https://www.prisma.io/">Prisma 7</a></td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">リンター・フォーマッター</td><td><img src="docs/icons/biome.svg" width="16" height="16" alt=""> <a href="https://biomejs.dev/">Biome</a></td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">テスト</td><td><img src="docs/icons/vitest.svg" width="16" height="16" alt=""> <a href="https://vitest.dev/">Vitest</a>（単体テスト）<br><img src="docs/icons/playwright.svg" width="16" height="16" alt=""> <a href="https://playwright.dev/">Playwright</a>（E2E テスト）</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">CI</td><td><img src="docs/icons/githubactions.svg" width="16" height="16" alt=""> <a href="https://docs.github.com/ja/actions">GitHub Actions</a></td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">ホスティング</td><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/vercel-dark.svg"><img src="docs/icons/vercel.svg" width="16" height="16" alt=""></picture> <a href="https://vercel.com/">Vercel</a></td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">AIエージェント</td><td><img src="docs/icons/claude.svg" width="16" height="16" alt=""> <a href="https://claude.com/product/claude-code">Claude Code</a><br><img src="docs/icons/codex.svg" width="16" height="16" alt=""> <a href="https://openai.com/codex/">Codex</a></td></tr>
</tbody>
</table>

## 技術選定について

### React / Next.js

> 画面設計の段階で、画面イメージの共有と UI/UX の改善を目的に、React と Next.js でプロトタイプを作成しました。これをきっかけに、実装でも引き続き使うことになりました。

- **選んだ理由**<br>
  画面の構成案は、[Figma](https://www.figma.com/)などのデザインツールではなく、実際に動作するアプリで示すことにしました。<br>
  作業に使える時間が2日程度だったので、画面設計の担当者が Figma の使い方を学びながらモックを作るのではなく、個人開発で使い慣れた React と Next.js で直接作ることにしました。<br>
  また、実際に動くものを触ってもらうほうが、UI/UX の改善に役立つ、より実用的で解像度の高い意見をメンバーから得られるとも考えました。

- **制作でも使い続けている理由**<br>
  当初は、学校で習った HTML/CSS、JavaScript、Flask、MySQL で作る方針でした。<br>
  しかし、プロトタイプをこれらの技術で作り直すと完成しないおそれがあったので、メンバーの意見を聞いた上で、プロトタイプをもとに制作を進める方針に変えました。

- **受け入れたトレードオフ**<br>
  チームには React/Next.js を読み書きできる人、学習時間を確保できる人が少なく、この技術で作り続けると、仕事が特定のメンバーに偏ります。<br>
  そこで、ほかのメンバーも日本語や中国語の指示で実装に参加できるよう、[AI エージェントを使った共同開発の仕組み](#ai-エージェントを使った共同開発の仕組み)を整備しました。

<br>

### Neon / Prisma / Better Auth

> 冷蔵庫にある食材の在庫情報を、どの端末からでも確認できるよう、DB を導入しました。<br>
> これに伴って、他人に在庫を見られたり、書き換えられたりするおそれがあるので、セキュリティ的な観点から認証機能を付けました。

<table width="100%">
<thead>
<tr><th align="center" width="28%" style="text-align: center; border-right: 1px solid rgba(128, 128, 128, 0.6)">技術</th><th align="center" width="2000" style="text-align: center">選んだ理由</th></tr>
</thead>
<tbody>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><img src="docs/icons/neon.svg" width="16" height="16" alt=""> <a href="https://neon.com/">Neon</a></td><td>公開先の <a href="https://vercel.com/">Vercel</a> と連携しやすいです。<br>使わない間に休止しても、次のアクセスで自動的に再開します。<br><br><a href="https://supabase.com/">Supabase</a> の無料プランは、7日ほど使わないと停止し、手動での再開が必要です。更に1年放置すると手動での再開すらも難しくなります。<br>冬休みに制作を一時的にストップすること、来年以降にアプリが動作しなくなるなどの手間とリスクを考慮し、避けることにしました。</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/prisma-dark.svg"><img src="docs/icons/prisma.svg" width="16" height="16" alt=""></picture> <a href="https://www.prisma.io/">Prisma</a></td><td>DB の操作を、SQL ではなく TypeScript で書くために使います。列名や型を間違えても、実行する前に型の検査で気づけます。入力値は SQL の文と分けて渡されるので、SQL インジェクションも防げます。<br>担当者が最初に勉強した ORM でもあり、AI エージェントが書いた DB の処理を、読んで確かめられます。<br><br>食材を変更する時は、在庫の更新と、「元に戻す」ための変更前の記録を、1つのトランザクションにまとめて保存します。途中で失敗すると両方とも取り消されるので、在庫だけが変わって元に戻せなくなることはありません。</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/betterauth-dark.svg"><img src="docs/icons/betterauth.svg" width="16" height="16" alt=""></picture> <a href="https://better-auth.com/">Better Auth</a></td><td>利用者のパスワードを安全に管理するため、自作ではなく、実績のある Better Auth を使いました（<a href="https://www.npmjs.com/package/better-auth">npm</a> で週に約2,300万回ダウンロード、2026年12月時点）。<br><br>パスワードのハッシュ化に加え、総当たりや CSRF への対策も標準で備えています。<br>脆弱性が見つかった時も、修正版に更新し、迅速に対応できます。</td></tr>
</tbody>
</table>

<br>

### Tailwind CSS / Motion

> スタイルとアニメーションの記述を、HTML構造と一緒に 単一の TSX ファイルに集約したいと考えて選びました。

CSS を別のファイルに分けると、コンポーネントを1つ編集するたびに、TSX と CSS ファイルを行き来することになり認知負荷が高まります。<br>
1つのコンポーネントに関する情報(構造、見た目、動き) を 1つのファイルにまとめることで、開発体験が高まると感じます。

これはAIを使った開発でも同じです。関連ファイルを探して読み込む量が減るため、トークンの消費を抑えやすく、AIもコンポーネントの全体像を把握しやすくなると考えています。
<table width="100%">
<thead>
<tr><th align="center" width="28%" style="text-align: center; border-right: 1px solid rgba(128, 128, 128, 0.6)">技術</th><th align="center" width="2000" style="text-align: center">選んだ理由</th></tr>
</thead>
<tbody>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><img src="docs/icons/tailwindcss.svg" width="16" height="16" alt=""> <a href="https://tailwindcss.com/">Tailwind CSS</a></td><td>スタイリングを TSX 要素の <code>className</code> propsとして書けます。<br>ユーティリティクラスを指定することで、クラス名を考える必要がなくなり、どのコンポーネントでも決められた値を使えるため、アプリ全体で CSS に一貫性を持たせやすいです。</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><img src="docs/icons/motion.png" width="16" height="16" alt=""> <a href="https://motion.dev/">Motion</a></td><td>アニメーションの記述を、TSX の要素の props として書けます。<br>Reactコンポーネントのライフサイクルの都合により、素のCSSでは実現困難な要素が消える時の動きも、その要素の <code>exit</code> propsに定義できます。</td></tr>
</tbody>
</table>

<br>

### TanStack Query / Zustand

> 買い物中に最新の在庫を見ながら記録でき、途中で通信が切れても、記録が消えないようにしたいと考えました。

そのためには、つながっている間は在庫を最新に保ち、切れている間の操作は端末に残しておく必要があります。

<table width="100%">
<thead>
<tr><th align="center" width="28%" style="text-align: center; border-right: 1px solid rgba(128, 128, 128, 0.6)">技術</th><th align="center" width="2000" style="text-align: center">選んだ理由</th></tr>
</thead>
<tbody>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><img src="docs/icons/reactquery.svg" width="16" height="16" alt=""> <a href="https://tanstack.com/query/latest">TanStack Query</a></td><td>同じ在庫をスマホと PC の両方から変更できるので、開いたままの画面は、表示が古くなることがあります。TanStack Query なら、サーバーから最新の在庫を取得して画面に反映する処理を、まとめて管理できます。<br>取得の途中で食材を変更した時は、その取得を取り消せるので、変更前の在庫で画面が上書きされるのを防げます。前回取得した時刻も分かるため、直後の無駄な通信も省けます。</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><img src="docs/icons/zustand.png" width="16" height="16" alt=""> <a href="https://zustand.docs.pmnd.rs/">Zustand</a></td><td>食材の変更は、サーバーに送り終えるまで端末に残しておかないと、通信が切れた時に失われます。Zustand の <code>persist</code> を使えば、変更を <code>localStorage</code> に保存できるので、アプリを閉じても、次に開いた時に送れます。<br>検索中の言葉や選択中の食材も、Zustand で管理します。React コンポーネントの外に状態を持つので、iPhone Duo の開閉で画面の配置が切り替わっても消えません。サーバーへの送信処理からも、同じ状態を直接読み書きできます。</td></tr>
</tbody>
</table>

<br>


## AI エージェントを使った共同開発の仕組み

同じことを頼んでも、AI エージェントが書くコードは、頼み方によって変わります。経験に差があるメンバーがそれぞれのやり方で頼むと、コードの書き方や品質がばらついてしまいます。そこで、誰が頼んでも同じルールと手順で開発が進むように、品質管理のための仕組みを作りました。

1. **依頼**：日本語や中国語で受けた依頼に対し、AI エージェントがどの画面をどう変えるかを説明し、了承を得てから実装に入ります。
2. **実装**：AI エージェントが、既存のコードを参考に、書き方をそろえて実装します。
3. **画面の確認**：スマホ、iPhone Duo、PC で表示が崩れないかを確かめ、メンバーが実際に操作して仕上げます。
4. **提出**：別の AI エージェントがコードを見直してから、Pull Request を出します。
5. **公開**：自動チェックに合格し、本人以外の承認がそろうと、本番に公開されます。

<table width="100%">
<thead>
<tr><th align="center" width="28%" style="text-align: center; border-right: 1px solid rgba(128, 128, 128, 0.6)">仕組み</th><th align="center" width="2000" style="text-align: center">役割と理由</th></tr>
</thead>
<tbody>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><a href="AGENTS.md">AGENTS.md</a></td><td>「<code>main</code> に直接 push しない」「DB や認証を変える前に管理者の了承を得る」などの共通ルールを書いています。<br>どの作業でも最初に読み込まれるので、頼み方に左右されません。</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">Skills</td><td><a href=".agents/skills/start-task/SKILL.md">作業の開始</a>、<a href=".agents/skills/submit/SKILL.md">提出</a>、<a href=".agents/skills/review-feedback/SKILL.md">指摘への対応</a>などで行う一連の手順の抽象化と、実装やレビュー時に参照させる<a href=".agents/skills/write-code/SKILL.md">コーディング規約</a>を分けて書いています。<br>使うときにだけ読み込ませ、関係のない指示に大事なルールが埋もれないようにしています。</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">AI によるレビュー</td><td>実装した側の説明は渡さず、<a href=".codex/agents/reviewer.toml">reviewer.toml</a> の指示と差分をもとに判断させます。<br>先に説明を読むと、正しく動く前提でコードを見てしまうからです。</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">自動チェック（CI）</td><td>GitHub Actions（<a href=".github/workflows/check.yml">check.yml</a>）で、型やテストに加えて、ほかの人の在庫に触れないか、今あるテストを理由なく書き換えていないかも調べます。<br>AI エージェントの見落としに備え、合格しないと公開できないようにしています。</td></tr>
</tbody>
</table>

## プロジェクトの実行方法

[Node.js](https://nodejs.org/) 22 と、Neon の PostgreSQL が必要です。

1. 依存関係を入れます。

   ```sh
   npm install
   ```

2. `.env.development.local` を作ります。

   ```sh
   DATABASE_URL=            # アプリの接続先（プールを通す接続）
   DATABASE_URL_UNPOOLED=   # マイグレーション用の直接の接続
   BETTER_AUTH_SECRET=      # 32文字以上のランダムな文字列
   ```

3. テーブルを作り、起動します。

   ```sh
   npm run db:migrate
   npm run dev
   ```

## ディレクトリ構成

```
prisma/                  スキーマとマイグレーション
public/icons/            食材の絵（WebP、168×168）
e2e/                     ブラウザでの通しのテスト
src/
  app/                   ページと API
  components/ui/         ボタン、入力欄、アイコンなど
  features/auth/         ログインと新規登録
  features/pantry/
    catalog.ts           候補の食材、分類、並び順
    schema.ts            Zod のスキーマと型
    model.ts             在庫の計算（画面とサーバーで同じ規則）
    server.ts            DB の読み書き
    state/               画面の状態、操作、送信待ちの操作
    components/          SP と PC で共通の部品
    sp/ ・ pc/           それぞれの配置。iPhone Duo は、開いて横にした時だけ pc/ を詰めた寸法で使う
  lib/                   認証、DB、アプリ名など
```

アプリ名は `src/lib/app.ts` の1か所で決めています。
