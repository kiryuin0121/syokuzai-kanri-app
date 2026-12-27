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

<table>
<thead>
<tr><th align="center" style="text-align: center; border-right: 1px solid rgba(128, 128, 128, 0.6)">役割</th><th align="center" style="text-align: center">技術</th></tr>
</thead>
<tbody>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">言語・フレームワーク</td><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/nextdotjs-dark.svg"><img src="docs/icons/nextdotjs.svg" width="16" height="16" alt=""></picture> <a href="https://nextjs.org/">Next.js 16</a>（<a href="https://nextjs.org/docs/app">App Router</a>、<a href="https://nextjs.org/docs/app/getting-started/cache-components">Cache Components</a>、<a href="https://react.dev/learn/react-compiler">React Compiler</a>）<br><img src="docs/icons/react.svg" width="16" height="16" alt=""> <a href="https://react.dev/">React 19</a><br><img src="docs/icons/typescript.svg" width="16" height="16" alt=""> <a href="https://www.typescriptlang.org/">TypeScript</a></td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">スタイリング</td><td><img src="docs/icons/tailwindcss.svg" width="16" height="16" alt=""> <a href="https://tailwindcss.com/">Tailwind CSS 4</a><br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/radixui-dark.svg"><img src="docs/icons/radixui.svg" width="16" height="16" alt=""></picture> <a href="https://www.radix-ui.com/">Radix UI</a>（ダイアログ）<br><img src="docs/icons/motion.png" width="16" height="16" alt=""> <a href="https://motion.dev/">Motion</a>（アニメーション）</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">状態管理</td><td><img src="docs/icons/zustand.png" width="16" height="16" alt=""> <a href="https://zustand.docs.pmnd.rs/">Zustand</a>（画面の状態、送信待ちの操作）<br><img src="docs/icons/reactquery.svg" width="16" height="16" alt=""> <a href="https://tanstack.com/query/latest">TanStack Query</a>（サーバーのデータ）</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">フォームと検証</td><td><img src="docs/icons/reacthookform.svg" width="16" height="16" alt=""> <a href="https://react-hook-form.com/">React Hook Form</a><br><img src="docs/icons/zod.svg" width="16" height="16" alt=""> <a href="https://zod.dev/">Zod</a></td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">認証</td><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/betterauth-dark.svg"><img src="docs/icons/betterauth.svg" width="16" height="16" alt=""></picture> <a href="https://better-auth.com/">Better Auth</a>（メールアドレスとパスワード）</td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">DB</td><td><img src="docs/icons/neon.svg" width="16" height="16" alt=""> <a href="https://neon.com/">Neon</a>（<img src="docs/icons/postgresql.svg" width="16" height="16" alt=""> <a href="https://www.postgresql.org/">PostgreSQL</a>）<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/prisma-dark.svg"><img src="docs/icons/prisma.svg" width="16" height="16" alt=""></picture> <a href="https://www.prisma.io/">Prisma 7</a></td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">品質</td><td><img src="docs/icons/biome.svg" width="16" height="16" alt=""> <a href="https://biomejs.dev/">Biome</a><br><img src="docs/icons/vitest.svg" width="16" height="16" alt=""> <a href="https://vitest.dev/">Vitest</a><br><img src="docs/icons/playwright.svg" width="16" height="16" alt=""> <a href="https://playwright.dev/">Playwright</a></td></tr>
<tr><td style="border-right: 1px solid rgba(128, 128, 128, 0.6)">AIエージェント</td><td><img src="docs/icons/claude.svg" width="16" height="16" alt=""> <a href="https://claude.com/product/claude-code">Claude Code</a><br><img src="docs/icons/codex.svg" width="16" height="16" alt=""> <a href="https://openai.com/codex/">Codex</a></td></tr>
</tbody>
</table>

## 技術選定について

### React / Next.js

> 画面設計の段階で、画面イメージの共有とUI/UXの改善目的のプロトタイプを作成したことをきっかけに、実装フェーズでも継続して使うことになりました。

- **選んだ理由**<br>
  画面の構成案は、[Figma](https://www.figma.com/)などのデザインツールで作成したものではなく、実際に動作するアプリで示すことにしました。<br>
  作業に使える時間が2日程度だったので、画面設計の担当者がFigmaのキャッチアップを行いながらモックを作成する手法ではなく、個人開発で使い慣れた React と Next.js で直接作成する手法を選びました。<br>
  また、メンバーから具体的な意見を集め、解像度の高い使う様子から課題を見つけるためです。

- **制作でも使い続けている理由**<br>
  当初は、学校で習った HTML/CSS、JavaScript、Flask、MySQL で作る方針でした。<br>
  しかし、作り直すと完成しないおそれがあったので、メンバー各員の合意を経て、プロトタイプをベースに制作する方針に変更しました。

- **受け入れたトレードオフ**<br>
  React と Next.js が分かるメンバーは限られます。<br>
  コードを書ける人だけで進めると、ほかのメンバーは制作に関われず、仕様の判断まで1人に偏ります。<br>
  そこで、メンバーは「何を作るか」と「触って使いやすいか」を判断し、コードと Git の操作は Codex に任せる分担にしました。<br>
  メンバーの母語に合わせて、指示は中国語で出せます（[マニュアル](docs/manual.ja.md)）。<br>
  コードを読めなくても本番を壊さないよう、Codex には [AGENTS.md](AGENTS.md) で、`main` への直接の変更を禁じ、DB と認証の変更には事前の了承を求めています。<br>
  型の検査・テスト・ビルドを通し、最後に React が分かる担当者が確認してから取り込みます。

<br>

### Neon / Prisma / Better Auth

> 冷蔵庫にある食材の在庫情報を、どの端末からでも確認できるよう、DB を導入しました。<br>
> これに伴って、他人に在庫を見られたり、書き換えられたりするおそれがあるので、セキュリティ的な観点から認証機能を付けました。

<table>
<thead>
<tr><th align="center" style="text-align: center; border-right: 1px solid rgba(128, 128, 128, 0.6)">技術</th><th align="center" style="text-align: center">選んだ理由</th></tr>
</thead>
<tbody>
<tr><td nowrap style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><img src="docs/icons/neon.svg" width="16" height="16" alt=""> <a href="https://neon.com/">Neon</a>&nbsp;&nbsp;&nbsp;&nbsp;</td><td>公開先の <a href="https://vercel.com/">Vercel</a> と連携しやすいです。<br>使わない間に休止しても、次のアクセスで自動的に再開します。<br><br><a href="https://supabase.com/">Supabase</a> の無料プランは、7日ほど使わないと停止し、手動での再開が必要です。更に1年放置すると手動での再開すらも難しくなります。<br>冬休みに制作を一時的にストップすること、来年以降にアプリが動作しなくなるなどの手間とリスクを考慮し、避けることにしました。</td></tr>
<tr><td nowrap style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/prisma-dark.svg"><img src="docs/icons/prisma.svg" width="16" height="16" alt=""></picture> <a href="https://www.prisma.io/">Prisma</a>&nbsp;&nbsp;&nbsp;&nbsp;</td><td>DB の操作を、SQL ではなく TypeScript で書くために使います。列名や型を間違えても、実行する前に型の検査で気づけます。入力値は SQL の文と分けて渡されるので、SQL インジェクションも防げます。<br>担当者が最初に勉強した ORM でもあり、AI エージェントが書いた DB の処理を、読んで確かめられます。<br><br>食材を変更する時は、在庫の更新と、「元に戻す」ための変更前の記録を、1つのトランザクションにまとめて保存します。途中で失敗すると両方とも取り消されるので、在庫だけが変わって元に戻せなくなることはありません。</td></tr>
<tr><td nowrap style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/icons/betterauth-dark.svg"><img src="docs/icons/betterauth.svg" width="16" height="16" alt=""></picture> <a href="https://better-auth.com/">Better Auth</a>&nbsp;&nbsp;&nbsp;&nbsp;</td><td>利用者のパスワードを安全に管理するため、自作ではなく、実績のある Better Auth を使いました（<a href="https://www.npmjs.com/package/better-auth">npm</a> で週に約2,300万回ダウンロード、2026年12月時点）。<br><br>パスワードのハッシュ化に加え、総当たりや CSRF への対策も標準で備えています。<br>脆弱性が見つかった時も、修正版に更新し、迅速に対応できます。</td></tr>
</tbody>
</table>

<br>

### Tailwind CSS / Motion

> スタイルとアニメーションの記述を、HTML構造と一緒に 単一の TSX ファイルに集約したいと考えて選びました。

CSS を別のファイルに分けると、コンポーネントを1つ編集するたびに、TSX と CSS ファイルを行き来することになり認知負荷が高まります。<br>
1つのコンポーネントに関する情報(構造、見た目、動き) を 1つのファイルにまとめることで、開発体験が高まると感じます。

これはAIを使った開発でも同じです。関連ファイルを探して読み込む量が減るため、トークンの消費を抑えやすく、AIもコンポーネントの全体像を把握しやすくなると考えています。
<table>
<thead>
<tr><th align="center" style="text-align: center; border-right: 1px solid rgba(128, 128, 128, 0.6)">技術</th><th align="center" style="text-align: center">選んだ理由</th></tr>
</thead>
<tbody>
<tr><td nowrap style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><img src="docs/icons/tailwindcss.svg" width="16" height="16" alt=""> <a href="https://tailwindcss.com/">Tailwind CSS</a>&nbsp;&nbsp;&nbsp;&nbsp;</td><td>スタイリングを TSX 要素の <code>className</code> propsとして書けます。<br>ユーティリティクラスを指定することで、クラス名を考える必要がなくなり、どのコンポーネントでも決められた値を使えるため、アプリ全体で CSS に一貫性を持たせやすいです。</td></tr>
<tr><td nowrap style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><img src="docs/icons/motion.png" width="16" height="16" alt=""> <a href="https://motion.dev/">Motion</a>&nbsp;&nbsp;&nbsp;&nbsp;</td><td>アニメーションの記述を、TSX の要素の props として書けます。<br>Reactコンポーネントのライフサイクルの都合により、素のCSSでは実現困難な要素が消える時の動きも、その要素の <code>exit</code> propsに定義できます。</td></tr>
</tbody>
</table>

<br>

### TanStack Query / Zustand

> 買い物中に最新の在庫を見ながら記録でき、途中で通信が切れても、記録が消えないようにしたいと考えました。

そのためには、つながっている間は在庫を最新に保ち、切れている間の操作は端末に残しておく必要があります。

<table>
<thead>
<tr><th align="center" style="text-align: center; border-right: 1px solid rgba(128, 128, 128, 0.6)">技術</th><th align="center" style="text-align: center">選んだ理由</th></tr>
</thead>
<tbody>
<tr><td nowrap style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><img src="docs/icons/reactquery.svg" width="16" height="16" alt=""> <a href="https://tanstack.com/query/latest">TanStack Query</a>&nbsp;&nbsp;&nbsp;&nbsp;</td><td>同じ在庫をスマホと PC の両方から変更できるので、開いたままの画面は、表示が古くなることがあります。TanStack Query なら、サーバーから最新の在庫を取得して画面に反映する処理を、まとめて管理できます。<br>取得の途中で食材を変更した時は、その取得を取り消せるので、変更前の在庫で画面が上書きされるのを防げます。前回取得した時刻も分かるため、直後の無駄な通信も省けます。</td></tr>
<tr><td nowrap style="border-right: 1px solid rgba(128, 128, 128, 0.6)"><img src="docs/icons/zustand.png" width="16" height="16" alt=""> <a href="https://zustand.docs.pmnd.rs/">Zustand</a>&nbsp;&nbsp;&nbsp;&nbsp;</td><td>食材の変更は、サーバーに送り終えるまで端末に残しておかないと、通信が切れた時に失われます。Zustand の <code>persist</code> を使えば、変更を <code>localStorage</code> に保存できるので、アプリを閉じても、次に開いた時に送れます。<br>検索中の言葉や選択中の食材も、Zustand で管理します。React コンポーネントの外に状態を持つので、iPhone Duo の開閉で画面の配置が切り替わっても消えません。サーバーへの送信処理からも、同じ状態を直接読み書きできます。</td></tr>
</tbody>
</table>

<br>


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
