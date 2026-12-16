"use client";

import { AnimatePresence, motion } from "motion/react";
import { Dialog } from "radix-ui";
import { useEffect, useLayoutEffect, useRef } from "react";
import { Button, IconButton, TextButton } from "@/components/ui/button";
import { bareInput, fieldBox } from "@/components/ui/field";
import { GearIcon, PlusIcon, SearchIcon } from "@/components/ui/icons";
import { APP_NAME } from "@/lib/app";
import { cn } from "@/lib/cn";
import { EXIT, SPRING, spring } from "@/lib/springs";
import { AddButton } from "../components/add-button";
import { ItemEditor } from "../components/item-editor";
import { SyncStatus, useListSync } from "../components/list-sync";
import { PantryList } from "../components/pantry-list";
import { RegisterForm } from "../components/register-form";
import { SearchCandidates } from "../components/search-candidates";
import {
  DELETE_TEXT,
  DELETE_TITLE,
  DeleteActions,
  SettingsBody,
} from "../components/settings";
import { SyncAlert } from "../components/sync-alert";
import { Tile } from "../components/tile";
import { Toast } from "../components/toast";
import { ViewSwitch } from "../components/view-switch";
import { usePantry, useUi } from "../state/provider";
import type { Layer, LayerName, View } from "../state/ui";
import { useKept } from "../state/use-kept";
import { useCategoryScroll } from "../use-category-scroll";
import { useDragSelect } from "../use-drag-select";
import { useCandidates, useInventory } from "../use-lists";
import { CategoryPager } from "./category-pager";
import { CategoryTabs } from "./category-tabs";
import { MultiBar, MultiEditor } from "./multi";
import { Backdrop, type Behind, Screen, ScreenHeader } from "./screen";
import { Sheet } from "./sheet";
import { usePullToSync } from "./use-pull-to-sync";

const find = <N extends LayerName>(layers: Layer[], name: N) =>
  layers.find((l): l is Extract<Layer, { name: N }> => l.name === name);

/** 面が下がって一覧が見えてから変える。変化を見逃さないようにする */
const AFTER_SHEET = 200;
const AFTER_COVER = 300;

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
      <div className="relative h-full overflow-hidden bg-[#000]">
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
              <AddScreen query={add.query} place={add.place} />
            </Screen>
          )}
          {register && (
            <Screen key="register" from="push" label="候補にない食材を登録">
              <RegisterScreen place={register.place} />
            </Screen>
          )}
          {settings && (
            <Screen key="settings" from="push" label="設定">
              <div className="flex h-full flex-col">
                <ScreenHeader title="設定" back="在庫一覧" onBack={close} />
                <div className="flex-1 overflow-y-auto px-4 pb-safe-40">
                  <SettingsBody onDelete={() => ui.open({ name: "delete" })} />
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
                title={(name) => (
                  <Dialog.Title className="truncate font-bold text-18">
                    {name}
                  </Dialog.Title>
                )}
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
              <DeleteActions onCancel={close} />
            </Sheet>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** 複数選択の品。ほかの端末で外された品は除く */
function useMultiItems() {
  const { snapshot } = usePantry();
  const multi = useUi((s) => s.multi);
  return multi.flatMap((id) => snapshot.items.find((i) => i.id === id) ?? []);
}

function Home({ selected }: { selected?: string }) {
  const { ui, snapshot, actions, today } = usePantry();
  const view = useUi((s) => s.view);
  const bought = useUi((s) => s.bought);
  const toast = useUi((s) => s.toast);
  const inventory = useInventory();
  const scroll = useCategoryScroll("home", inventory.shownCategories, {
    tail: true,
  });
  const { restore } = scroll;
  useLayoutEffect(() => void restore(), [restore]);
  const sync = useListSync();
  usePullToSync(scroll.ref, sync);
  const buying = view === "buy";
  const shopping = buying && Object.keys(bought).length > 0;
  const multiItems = useMultiItems();
  const multi = multiItems.map((i) => i.id);
  const selecting = multi.length > 0;
  const toggleBought = (id: string) => {
    const target = snapshot.items.find((i) => i.id === id);
    if (target) actions.toggleBought(target);
  };
  // 買うものの表示では、なぞった品を続けて「買った」にする
  useDragSelect(
    scroll.ref,
    buying ? Object.keys(bought) : multi,
    buying ? toggleBought : ui.toggleMulti,
    view === "all" || buying,
  );

  const change = (next: View) => {
    scroll.toTop();
    ui.setView(next);
  };

  return (
    <div className="absolute inset-0 flex flex-col bg-white pt-[env(safe-area-inset-top)]">
      <div className="shrink-0 short:flex short:items-center">
        <header className="flex h-[max(3.5rem,54px)] short:contents items-center pr-1 pl-4">
          <h1 className="short:ml-4 whitespace-nowrap font-bold text-19">
            {APP_NAME}
          </h1>
          <div className="ml-2.5">
            <SyncAlert />
          </div>
          <IconButton
            className="short:order-2 ml-auto short:ml-0 size-[max(3.125rem,48px)]"
            aria-label="在庫を探す"
            onClick={() => ui.open({ name: "search" })}
          >
            <SearchIcon className="size-[max(1.5rem,24px)]" />
          </IconButton>
          <IconButton
            className="short:order-2 short:mr-1 size-[max(3.125rem,48px)]"
            aria-label="設定"
            onClick={() => ui.open({ name: "settings" })}
          >
            <GearIcon className="size-[max(1.625rem,26px)]" />
          </IconButton>
        </header>
        <div className="short:order-1 short:min-w-0 short:flex-1 px-4 short:px-2 pt-0.5 short:pt-1">
          <ViewSwitch
            value={view}
            buy={inventory.buy}
            due={inventory.due}
            onChange={change}
          />
        </div>
      </div>
      <CategoryTabs
        id="home"
        // 一覧の分類の見出しと同じ大きさ
        tabClassName="text-17"
        categories={inventory.shownCategories}
        current={scroll.current}
        onSelect={scroll.jump}
      />
      <CategoryPager scroll={scroll}>
        <SyncStatus sync={sync} />
        <motion.main
          layoutScroll
          style={{ y: sync.y }}
          {...scroll.scroller}
          className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-[max(8rem,var(--tail,0px))]"
        >
          <PantryList
            items={inventory.items}
            counts={view === "due" ? undefined : inventory.headCounts}
            plus={
              view === "all"
                ? {
                    label: "の食材を追加",
                    onPress: (place) =>
                      ui.open({ name: "add", query: "", place }),
                  }
                : undefined
            }
          >
            {(item) => {
              const marked = multi.includes(item.id);
              const checked = marked || (buying && !!bought[item.id]);
              return (
                <Tile
                  name={item.name}
                  icon={item.icon}
                  state={item.state}
                  due={item.due}
                  today={today}
                  selected={selected === item.id || marked}
                  bought={buying && !!bought[item.id]}
                  mark={
                    checked ? "check" : buying || selecting ? "ring" : undefined
                  }
                  toggle={buying || selecting}
                  onPress={() => {
                    if (buying) actions.toggleBought(item);
                    else if (selecting) ui.toggleMulti(item.id);
                    else ui.open({ name: "item", id: item.id });
                  }}
                />
              );
            }}
          </PantryList>
        </motion.main>
      </CategoryPager>

      <div className="pointer-events-none absolute inset-x-4 bottom-safe-16 z-6">
        <motion.div
          initial={false}
          animate={{ y: toast && !buying && !selecting ? "-3.75rem" : "0rem" }}
          transition={spring(0.46, 0.14)}
          className="flex items-center justify-end gap-3"
        >
          <AnimatePresence initial={false}>
            {shopping && (
              <motion.div
                key="finish"
                initial={{ y: 90, opacity: 0 }}
                animate={{ y: 0, opacity: 1, transition: SPRING.toast }}
                exit={{ y: 24, opacity: 0, transition: EXIT }}
                className="pointer-events-auto min-w-0 flex-1"
              >
                <Button
                  className="h-14 w-full rounded-full"
                  onClick={() => change("all")}
                >
                  買い物を終える
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
          <motion.button
            type="button"
            aria-label="食材を追加"
            // 複数選択の間は、下から出る操作の後ろに隠れる
            inert={selecting}
            onClick={() => ui.open({ name: "add", query: "" })}
            whileTap={{ scale: 0.93 }}
            transition={SPRING.press}
            className={cn(
              "pointer-events-auto flex size-14 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-150",
              // 「買い物を終える」が出ている間は、そちらを主にする
              shopping
                ? "border-control bg-white text-ink"
                : "border-ink bg-ink text-white",
            )}
          >
            <PlusIcon />
          </motion.button>
        </motion.div>
        <Toast
          swipe
          hide={buying || selecting}
          className="inset-x-0 bottom-0 mx-auto max-w-132"
        />
      </div>
      <AnimatePresence>
        {selecting && <MultiBar key="multi" items={multiItems} />}
      </AnimatePresence>
    </div>
  );
}

function Search() {
  const { ui, today } = usePantry();
  const query = useUi((s) => s.query);
  const { items, headCounts } = useInventory(query);
  const input = useRef<HTMLInputElement>(null);
  const word = query.trim();

  useEffect(() => input.current?.focus({ preventScroll: true }), []);

  return (
    <motion.div
      role="dialog"
      aria-label="在庫を探す"
      className="absolute inset-0 z-10 flex flex-col bg-white pt-[env(safe-area-inset-top)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.2 } }}
      exit={{ opacity: 0, transition: { duration: 0.24 } }}
    >
      <div className="flex shrink-0 items-center gap-2.5 border-line border-b px-4 pt-1 pb-2.5">
        <motion.div
          className={cn(fieldBox, "h-10 flex-1")}
          initial={{ clipPath: "inset(0% 0% 0% 62%)" }}
          animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
          transition={spring(0.44)}
        >
          <SearchIcon className="shrink-0" />
          <input
            ref={input}
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="在庫を探す"
            value={query}
            onChange={(e) => ui.setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.currentTarget.blur();
              }
            }}
            className={bareInput}
          />
        </motion.div>
        <motion.button
          type="button"
          initial={{ x: 30, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={SPRING.move}
          onClick={() => ui.close()}
          className="-my-0.5 -mr-2 tap-h-11 shrink-0 px-2 text-15"
        >
          やめる
        </motion.button>
      </div>
      {word && (
        <motion.div
          layoutScroll
          className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-safe-40"
        >
          <p role="status" className="mb-2.5 text-13 text-ink-2">
            在庫の中で「{word}」を含む {items.length}品
          </p>
          <PantryList items={items} counts={headCounts}>
            {(item) => (
              <Tile
                name={item.name}
                icon={item.icon}
                state={item.state}
                due={item.due}
                today={today}
                highlight={word}
                onPress={() => ui.open({ name: "item", id: item.id })}
              />
            )}
          </PantryList>
          <SearchCandidates word={word} />
        </motion.div>
      )}
    </motion.div>
  );
}

function AddScreen({
  query: initial,
  place,
}: {
  query: string;
  place?: string;
}) {
  const { ui, actions, today } = usePantry();
  const layers = useUi((s) => s.layers);
  const [query, setQuery] = useKept("add", initial);
  const c = useCandidates(query);
  const scroll = useCategoryScroll("add", c.categories, { tail: true });
  const { toTop, showPlace, restore } = scroll;
  const keys = c.picked.map((p) => p.key);
  useDragSelect(scroll.ref, keys, ui.togglePick);

  const opened = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 開いた時と、語を変えた時だけ動かす
  useLayoutEffect(() => {
    const first = !opened.current;
    opened.current = true;
    if (first && restore()) return;
    if (place && !query) showPlace(place);
    else toTop();
  }, [query]);

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 short:flex short:items-center">
        <ScreenHeader
          title="食材を追加"
          back="閉じる"
          close
          onBack={() => ui.close()}
          className="short:flex-1 short:border-b-0"
        />
        <div className="px-4 pt-2.5 short:w-70 short:pt-1">
          <div className={cn(fieldBox, "h-10.5")}>
            <SearchIcon className="shrink-0" />
            <input
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              aria-label="候補から探す"
              placeholder="候補から探す"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={cn(bareInput, "placeholder:text-15")}
            />
          </div>
        </div>
      </div>
      <CategoryTabs
        id="add"
        categories={c.categories}
        current={scroll.current}
        onSelect={scroll.jump}
      />
      <CategoryPager scroll={scroll}>
        <motion.div
          layoutScroll
          {...scroll.scroller}
          className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-[max(1.5rem,var(--tail,0px))]"
        >
          <PantryList
            items={c.items}
            notes={c.notes}
            plus={
              query.trim()
                ? undefined
                : {
                    label: "に食材を登録",
                    onPress: (place) => ui.open({ name: "register", place }),
                  }
            }
          >
            {(item) => {
              const on = keys.includes(item.key);
              return (
                <Tile
                  name={item.name}
                  icon={item.icon}
                  today={today}
                  highlight={query}
                  selected={on}
                  mark={on ? "check" : "ring"}
                  toggle
                  onPress={() => ui.togglePick(item.key)}
                />
              );
            }}
          </PantryList>
          {c.items.length === 0 && (
            <p role="status" className="pt-2 text-14 text-ink-2">
              「{query.trim()}」に合う候補はありません
            </p>
          )}
        </motion.div>
      </CategoryPager>
      <div className="shrink-0 border-line-bar border-t bg-white px-4 pt-1 short:flex short:items-center short:gap-6 short:pt-2 short:pb-safe-8 pb-safe-16">
        <div className="flex min-w-0 flex-1 items-center justify-between gap-4">
          <p aria-live="polite" className="min-w-0 truncate font-bold text-14">
            {c.picked
              .slice(0, 2)
              .map((p) => p.name)
              .join("、")}
            {c.picked.length > 2 && ` ほか${c.picked.length - 2}品`}
          </p>
          <TextButton
            className="tap-h-12 -mr-4 shrink-0 px-4 text-14 after:hidden"
            onClick={() => ui.open({ name: "register" })}
          >
            候補にない食材を登録
          </TextButton>
        </div>
        <AddButton
          count={c.picked.length}
          className="mt-0.5 short:mt-0 w-full short:w-50"
          onClick={() => {
            ui.close(layers.length);
            actions.addPicked(AFTER_COVER);
          }}
        />
      </div>
    </div>
  );
}

function RegisterScreen({ place }: { place?: string }) {
  const { ui } = usePantry();
  return (
    <div className="flex h-full flex-col">
      <ScreenHeader
        title="候補にない食材を登録"
        back="候補"
        onBack={() => ui.close()}
      />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
        <RegisterForm id="register-sp" place={place} />
      </div>
      <div className="flex shrink-0 justify-end px-4 pt-3 pb-safe-34">
        <Button type="submit" form="register-sp" className="w-50">
          登録して選ぶ
        </Button>
      </div>
    </div>
  );
}
