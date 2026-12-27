---
name: write-code
description: コードを書く・直す・見直す時の基準。start-task の実装の前と、submit の提出の前に使う。
---

使っている技術の公式文書が推奨することを、基準にする。関数の長さの上限（150行）と複雑さの上限（20）だけは、このアプリの決まり。

- **書く前に、下の「手本」から近いものを開き、同じ形で書く。** 手本と基準が食い違う時は、基準に従う。
- 頼まれた範囲の外にある違反は、直さずに報告する。
- 基準を守れない時は、黙って外れず、理由を PR に書く。
- ここにないことは、公式文書を調べてから決める。推測で「推奨」と言わない。
- 〔機械〕は `npm run check` が止める。〔確認〕は、提出の前に差分を1つずつ見て確かめる。
- 〔機械〕を外れる理由がある時は、すぐ上の行に、`biome-ignore` か `// 基準の例外 5-1: 10文字以上の理由` を書き、`.github/exceptions/` にも足す。
- API を増やしたら、`e2e/isolation.spec.ts` に足し、ほかの人のデータに触れないことを確かめる。

## 手本

| 書くもの | 手本 |
|---|---|
| 在庫の読み書き | `src/features/pantry/server.ts` |
| API | `src/app/api/items/route.ts`（確認は `src/lib/api.ts` が行う） |
| 入力の検証と型 | `src/features/pantry/schema.ts` |
| 計算だけの処理と、そのテスト | `src/features/pantry/model.ts`、`__tests__/model.test.ts` |
| ブラウザからの通信 | `src/features/pantry/state/api.ts`、`state/pantry-query.ts` |
| 画面の状態 | `src/features/pantry/state/ui.ts` |
| 在庫を変える操作 | `src/features/pantry/state/actions.ts` |
| 共通の部品 | `src/components/ui/search-box.tsx`、`button.tsx` |
| 入力欄のある画面 | `src/features/pantry/components/register/register-form.tsx` |
| スマホと PC の画面 | `src/features/pantry/sp/search.tsx`、`pc/stock-pane.tsx` |
| 画面のテスト | `e2e/sp.spec.ts`、`e2e/pc.spec.ts`、`e2e/duo.spec.ts` |

在庫の画面には、2-1、4-3、4-6 と違う作りがある。理由は `pantry-app.tsx`、`state/provider.tsx`、`state/outbox.ts` に書いてある。直さず、ほかの画面では真似しない。

## 1. データと安全

1. DB の読み書きは、サーバーだけで動くデータアクセス層にまとめる。先頭に `import "server-only"` を書く。〔機械〕[Next.js: Data Access Layer](https://nextjs.org/docs/app/guides/data-security#data-access-layer)
2. ログインの確認に加え、**そのデータが本人のものか**を、読み書きのたびにサーバーで確かめる。画面、layout、proxy での確認だけに頼らない。〔機械・確認〕[Next.js: Authentication and authorization](https://nextjs.org/docs/app/guides/data-security#authentication-and-authorization)、[Better Auth: Next.js](https://www.better-auth.com/docs/integrations/next)
3. 画面から届く値は、必ずサーバーで検証する。〔機械・確認〕[Next.js: Validating client input](https://nextjs.org/docs/app/guides/data-security#validating-client-input)
4. 画面に渡すのは、表示に必要な項目だけにする。〔確認〕[Next.js: Data Access Layer](https://nextjs.org/docs/app/guides/data-security#data-access-layer)
5. 秘密の値は環境変数に置き、`process.env` を読む場所を限る。`NEXT_PUBLIC_` は、公開してよい値だけに付ける。〔機械・確認〕[Next.js: Production checklist](https://nextjs.org/docs/app/guides/production-checklist#security)
6. 型は Zod の定義から `z.infer` で作り、同じ形を手で書き直さない。〔確認〕[Zod: Basics](https://zod.dev/basics)
7. 一覧の1件ごとに問い合わせず、まとめて取る。必要な項目だけを取る。〔確認〕[Prisma 7: Best practices](https://www.prisma.io/docs/orm/v7/more/best-practices)
8. SQL を直接書く時は、値を文字列でつながず、必ずパラメーターで渡す。〔機械・確認〕[Prisma 7: Best practices](https://www.prisma.io/docs/orm/v7/more/best-practices)
9. 本番の DB に `migrate dev` と `db push` を使わない。〔確認〕[Prisma 7: Best practices](https://www.prisma.io/docs/orm/v7/more/best-practices)

## 2. サーバーとブラウザの分担

1. `"use client"` は、操作や状態が要る部品のファイルにだけ付け、画面の大きな範囲には付けない。〔確認〕[Next.js: Reducing JS bundle size](https://nextjs.org/docs/app/getting-started/server-and-client-components#reducing-js-bundle-size)
2. Server Component から、自分のアプリの Route Handler を呼ばない。データアクセス層を直接呼ぶ。〔確認〕[Next.js: Production checklist](https://nextjs.org/docs/app/guides/production-checklist#data-fetching-and-caching)
3. データの取り方は1つに決め、混ぜない。〔機械・確認〕[Next.js: Data fetching approaches](https://nextjs.org/docs/app/guides/data-security#data-fetching-approaches)
4. 起こりうる失敗（入力の誤りなど）は、例外ではなく戻り値で表す。想定外の失敗は例外にし、error boundary で受ける。〔確認〕[Next.js: Error handling](https://nextjs.org/docs/app/getting-started/error-handling)

## 3. 部品と状態

1. 1つの部品は、1つのことだけを受け持つ。大きくなったら分ける。〔機械・確認〕[React: Thinking in React](https://react.dev/learn/thinking-in-react)
2. 部品と Hook は純粋にする。描画の途中で副作用を起こさず、props と state を直接書き換えない。〔機械・確認〕[React: Rules of React](https://react.dev/reference/rules)
3. Hook は、部品か Hook の先頭で呼ぶ。条件や繰り返しの中では呼ばない。〔機械〕[React: Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks)
4. 計算で出せる値を state に入れない。同じデータを2か所に持たず、選んだ物は id だけを持つ。〔確認〕[React: Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure)
5. 矛盾しうる複数の真偽値は、1つの `status` にまとめる。〔確認〕[React: Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure)
6. Effect は、React の外と同期する時だけ使う。表示用の計算は描画中に、操作への反応はイベントの中で行う。state をまるごと戻すには `key` を変える。〔確認〕[React: You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)
7. 新しいコードのメモ化は React Compiler に任せる。`useMemo` と `useCallback` は、細かい制御が要る時だけ使う。〔確認〕[React Compiler](https://react.dev/learn/react-compiler/introduction)
8. Hook を使わない関数に `use` を付けない。自作の Hook は、具体的な用途に絞る。〔確認〕[React: Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks)

## 4. TanStack Query と Zustand

1. 取得に使う、変わりうる値は、すべて query key に入れる。〔確認〕[TanStack Query: Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys)
2. `fetch` の失敗は `res.ok` で調べて、例外にする。〔確認〕[TanStack Query: Query Functions](https://tanstack.com/query/latest/docs/framework/react/guides/query-functions)
3. 読み直しの多さは、まず `staleTime` で調整する。〔確認〕[TanStack Query: Important Defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults)
4. 同じ取得を複数の場所で使う時は、`queryOptions` で key と関数をまとめる。〔確認〕[TanStack Query: Query Options](https://tanstack.com/query/latest/docs/framework/react/guides/query-options)
5. Zustand の store をモジュールの直下に作らない。サーバーで利用者どうしの状態が混ざるおそれがあるので、部品の中で作って Context で渡す。〔機械・確認〕[Zustand: Next.js](https://zustand.docs.pmnd.rs/learn/guides/nextjs)
6. store は `set` か `setState` で更新する。アプリ全体の状態は1つの store に置き、大きくなったら slice に分ける。〔確認〕[Zustand: Flux inspired practice](https://zustand.docs.pmnd.rs/learn/guides/flux-inspired-practice)

## 5. 見た目と使いやすさ

1. 色や大きさなど、デザインの決まりになる値は `@theme` に定義する。〔機械・確認〕[Tailwind CSS: Theme variables](https://tailwindcss.com/docs/theme)
2. 同じ見た目を複数のファイルで使う時は、部品にする。〔確認〕[Tailwind CSS: Managing duplication](https://tailwindcss.com/docs/styling-with-utility-classes#managing-duplication)
3. クラス名を文字列の組み立てで作らない。完全な名前を、値ごとに対応させる。〔機械・確認〕[Tailwind CSS: Dynamic class names](https://tailwindcss.com/docs/detecting-classes-in-source-files#dynamic-class-names)
4. スマホの見た目を先に書き、広い画面の分を上書きする。〔確認〕[Tailwind CSS: Mobile-first](https://tailwindcss.com/docs/responsive-design#working-mobile-first)
5. 操作できる物には、読み上げで分かる名前を付ける。〔機械・確認〕[Radix: Accessibility](https://www.radix-ui.com/primitives/docs/overview/accessibility)
6. 「視差効果を減らす」設定の人には、大きな移動の動きを、透明度の変化に置き換える。〔確認〕[Motion: Accessibility](https://motion.dev/docs/react-accessibility)

## 6. テスト

1. 動きを変えたら、その動きのテストも出す。**不具合を直す時は、先に失敗するテストを書き、それから直す。**〔確認〕[Vitest: Testing in Practice](https://vitest.dev/guide/learn/testing-in-practice)
2. 内部の作りではなく、約束した入力と結果を確かめる。1つのテストで確かめる動きは1つにする。〔確認〕同上
3. 空、境界、失敗の場合も確かめる。`toBeDefined()` だけのような、ほとんど何でも通る確認で済ませない。〔機械・確認〕[Vitest: Writing Tests with AI](https://vitest.dev/guide/learn/writing-tests-with-ai)
4. 速くて確実な部分は、偽物に置き換えず本物で確かめる。〔確認〕[Vitest: Testing in Practice](https://vitest.dev/guide/learn/testing-in-practice)
5. 画面のテストは、`getByRole` や `getByLabel` など、利用者に見えるもので要素を探す。〔機械・確認〕[Playwright: Best Practices](https://playwright.dev/docs/best-practices)
6. 確認は `await expect(...)` で待つ。決まった秒数だけ待つ書き方にしない。〔機械・確認〕同上
7. テストどうしを独立させ、順番に頼らない。〔確認〕同上

## 提出の前の見直し

1. 書いた時の記憶に頼らず、`git diff origin/main...HEAD` を初めから読み直す。
2. 〔確認〕の項目を章ごとに確かめ、関係する番号、結果、根拠のファイルと行を表にする。PR の「基準の見直し」に、たたんで載せる。
3. 違反は直し、1 からやり直す。直せないものは、項目の番号と理由を PR に書く。
4. 確かめていない項目を「確認済み」と書かない。
