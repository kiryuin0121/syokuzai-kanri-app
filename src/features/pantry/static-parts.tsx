import { APP_NAME } from "@/lib/app";

/** 操作で変わらない部分。サーバーで描き、page.tsx から渡す */
export const staticParts = {
  title: (
    <h1 className="short:ml-4 pc:h-8.5 duo:h-8.5 shrink-0 whitespace-nowrap pc:pl-2 duo:pl-2 font-bold duo:text-18 text-19 pc:text-20">
      {APP_NAME}
    </h1>
  ),
  deleteText: (
    <>
      在庫の一覧と、登録した食材がすべて消えます。
      <br />
      スマホと PC の両方から消え、元に戻せません。
    </>
  ),
};

export type StaticParts = typeof staticParts;
