# 食材管理アプリ

家の食材を「ある・少ない・ない」の3つの状態で管理し、売り場で買うものがすぐ分かる Web アプリです。スマホ、開いて横にした iPhone Duo（幅 900px・高さ 500px 以上）、PC（幅 1024px 以上）で配置が切り替わり、同じアカウントで在庫を共有します。

## できること

- 食材の状態と期限の記録、一覧から外す操作と、その取り消し
- 買うもの・期限が近い品（3日以内）の表示
- 185品の候補からの追加と、候補にない食材の登録。小分類ごとの「＋」からも開ける
- 在庫と候補の検索
- 複数の品の状態をまとめて変える・一覧から外す
- 左右のスワイプでの分類の切り替え（スマホ）
- iPhone Duo の開閉や画面の回転をしても、見ていた位置と入力の途中の内容を引き継ぐ
- 一覧の同期（先頭で、スマホは下へ引っ張る、PC は上へスクロールする）。前の読み込みから10秒以内は通信せず、最新の状態であることだけを伝える
- 一覧・買うもの・候補の連続選択（スマホは長押ししてなぞる、PC は長押しか Shift を押しながらドラッグ）
- スマホで開くための QR コード（PC のログイン画面と設定）
- 通信できない間の変更を端末にため、つながった時に送る

## 技術

| 役割 | 使うもの |
|---|---|
| フレームワーク | Next.js 16（App Router、Cache Components、React Compiler）、React 19、TypeScript |
| 見た目 | Tailwind CSS 4、Radix UI（ダイアログ）、Motion（動き） |
| 状態 | Zustand（画面の状態、送信待ちの操作）、TanStack Query（サーバーのデータ） |
| フォームと検証 | React Hook Form、Zod |
| 認証 | Better Auth（メールアドレスとパスワード） |
| DB | Neon（PostgreSQL）、Prisma 7 |
| 品質 | Biome、Vitest、Playwright |

## 開発の始め方

Node.js 22 と、Neon の PostgreSQL が必要です。

1. 依存関係を入れる。

   ```sh
   npm install
   ```

2. `.env.development.local` を作る。

   ```sh
   DATABASE_URL=            # アプリの接続先（プールを通す接続）
   DATABASE_URL_UNPOOLED=   # マイグレーション用の直接の接続
   BETTER_AUTH_SECRET=      # 32文字以上のランダムな文字列
   ```

3. テーブルを作り、起動する。

   ```sh
   npm run db:migrate
   npm run dev
   ```

## コマンド

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発用サーバー（http://localhost:3000） |
| `npm run build` / `npm start` | 本番用のビルドと起動 |
| `npm run lint` / `npm run format` | Biome の検査／自動修正 |
| `npm run typecheck` | 型の検査 |
| `npm test` | 在庫の計算・日付・検索のテスト |
| `npm run test:e2e` | ブラウザでの通しのテスト。初回は `npx playwright install chromium` が必要 |
| `npm run db:migrate` | スキーマの変更からマイグレーションを作って当てる |

環境変数 `BASE_URL` に URL を入れると、公開した環境に対しても通しのテストを動かせます。テストは使い捨てのアカウントを作り、最後に削除します。

## 構成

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

## API

どの操作も、終わった後の在庫 `{ items, changes }` を返します。ログインしていない時は 401 です。

| メソッドとパス | 内容 |
|---|---|
| `GET /api/items` | 在庫と、最近の変更を読む |
| `POST /api/items` | 品を追加 |
| `PATCH /api/items` | 状態と期限を変える |
| `DELETE /api/items` | 一覧から外す |
| `DELETE /api/changes` | 変更を取り消す |
| `/api/auth/*` | Better Auth |

変更には、画面で作った記録の ID を付けて送ります。同じ ID の操作が2度届いても、1度だけ当たります。

## 公開

`main` に push すると、Vercel が本番に公開します。ほかのブランチはプレビューになります。本番へのビルドの時に、マイグレーションが自動で当たります（`scripts/vercel-build.mjs`）。

必要な環境変数は `DATABASE_URL`、`DATABASE_URL_UNPOOLED`、`BETTER_AUTH_SECRET` です。プレビュー環境も本番と同じ DB につながります。
