"use client";

import { AnimatePresence } from "motion/react";
import { Dialog } from "radix-ui";
import { ItemEditor, ItemHead } from "../components/item-editor";
import {
  DELETE_TEXT,
  DELETE_TITLE,
  DeleteActions,
  SettingsBody,
} from "../components/settings";
import { usePantry, useUi } from "../state/provider";
import type { Layer, LayerName } from "../state/ui";
import { useMultiItems } from "../use-lists";
import { AddScreen } from "./add-screen";
import { Home } from "./home";
import { MultiEditor } from "./multi";
import { RegisterScreen } from "./register-screen";
import { Backdrop, type Behind, Screen, ScreenHeader } from "./screen";
import { Search } from "./search";
import { Sheet } from "./sheet";

const find = <N extends LayerName>(layers: Layer[], name: N) =>
  layers.find((l): l is Extract<Layer, { name: N }> => l.name === name);

/** 面が下がって一覧が見えてから変える。変化を見逃さないようにする */
const AFTER_SHEET = 200;

/** 1列の配置。一覧の上に、画面と下から出る面を重ねる */
export function SpApp() {
  const { ui, snapshot, actions } = usePantry();
  const layers = useUi((s) => s.layers);
  const add = find(layers, "add");
  const settings = find(layers, "settings");
  const register = find(layers, "register");
  const itemId = find(layers, "item")?.id;
  const item = snapshot.items.find((i) => i.id === itemId);
  const multiItems = useMultiItems();
  const behind: Behind = add ? "cover" : settings ? "push" : null;
  const close = () => ui.close();

  return (
    <div className="fixed inset-0 bg-white pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <div className="relative h-full overflow-hidden bg-black">
        <Backdrop behind={behind}>
          <Home selected={item?.id} />
          <AnimatePresence initial={false}>
            {find(layers, "search") && <Search key="search" />}
          </AnimatePresence>
        </Backdrop>

        <AnimatePresence initial={false}>
          {add && (
            <Screen
              key={`add-${add.id}`}
              from="cover"
              label="食材を追加"
              behind={register ? "push" : null}
            >
              <AddScreen place={add.place} />
            </Screen>
          )}
          {register && (
            <Screen key="register" from="push" label="候補にない食材を登録">
              <RegisterScreen />
            </Screen>
          )}
          {settings && (
            <Screen key="settings" from="push" label="設定">
              <div className="flex h-full flex-col">
                <ScreenHeader title="設定" back="在庫一覧" onBack={close} />
                <div className="flex-1 overflow-y-auto px-4 pb-safe-40">
                  <SettingsBody
                    logoutClassName="mt-8"
                    deleteClassName="mt-9"
                    onDelete={() => ui.open({ name: "delete" })}
                  />
                </div>
              </div>
            </Screen>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {item && (
            <Sheet key={`item-${item.id}`} onClose={close}>
              <ItemEditor
                item={item}
                head={
                  <ItemHead
                    item={item}
                    imageSize={40}
                    className="mt-1 mb-4 gap-3"
                  >
                    <Dialog.Title className="truncate font-bold text-18">
                      {item.name}
                    </Dialog.Title>
                  </ItemHead>
                }
                dueLabelClassName="mt-4 short:mt-1"
                saveClassName="mt-5.5"
                onSave={(state, due) => {
                  ui.close();
                  setTimeout(
                    () => actions.saveItem(item, state, due),
                    AFTER_SHEET,
                  );
                }}
                onRemove={() => {
                  ui.close();
                  setTimeout(() => actions.removeItems([item]), AFTER_SHEET);
                }}
              />
            </Sheet>
          )}
          {find(layers, "multi") && multiItems.length > 0 && (
            <Sheet key="multi" onClose={close}>
              <MultiEditor
                count={multiItems.length}
                onSave={(state) => {
                  ui.close();
                  setTimeout(
                    () => actions.saveMany(multiItems, state),
                    AFTER_SHEET,
                  );
                }}
              />
            </Sheet>
          )}
          {find(layers, "delete") && (
            <Sheet key="delete" onClose={close}>
              <Dialog.Title className="mt-2 text-center font-bold text-18">
                {DELETE_TITLE}
              </Dialog.Title>
              <p className="mt-3 text-center text-15 text-ink-2 leading-[1.6]">
                {DELETE_TEXT}
              </p>
              <DeleteActions
                className="mt-5.5 flex-col gap-2.5"
                buttonClassName="shrink-0"
                onCancel={close}
              />
            </Sheet>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
