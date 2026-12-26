import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { initialOutbox, type OutboxState } from "./outbox";
import { initialUi, type UiState } from "./ui";

/** 画面の状態（ui.ts）と、送り終えていない操作（outbox.ts）を合わせた、1つの store */
export type PantryState = UiState & OutboxState;

export const createPantryStore = (userId: string) =>
  createStore<PantryState>()(
    persist((): PantryState => ({ ...initialUi, ...initialOutbox }), {
      name: `pantry-outbox:${userId}`,
      // 端末に残すのは、送り終えていない操作だけ
      partialize: ({ ops }) => ({ ops }),
      // サーバーで描いた画面と食い違わないよう、表示した後に読み込む
      skipHydration: true,
    }),
  );

export type PantryStore = ReturnType<typeof createPantryStore>;
