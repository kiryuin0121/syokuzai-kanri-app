"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { AppQr } from "@/components/ui/app-qr";
import { Button, TextButton } from "@/components/ui/button";
import { bareInput, fieldBox } from "@/components/ui/field";
import {
  CloseIcon,
  GearIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/ui/icons";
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
import { usePullToSync } from "../sp/use-pull-to-sync";
import { usePantry, useUi } from "../state/provider";
import type { View } from "../state/ui";
import { useKept } from "../state/use-kept";
import { useCategoryScroll } from "../use-category-scroll";
import { useDragSelect } from "../use-drag-select";
import { useCandidates, useInventory } from "../use-lists";
import { CategoryRows } from "./category-rows";
import { Dialog } from "./dialog";
import { MultiPanel, PickedPanel } from "./panels";
import { useWheelToSync } from "./use-wheel-to-sync";

const AFTER_ADD = 260;

/** 3列の配置。duo は、iPhone Duo を開いて横にした時の、指で使う詰めた寸法 */
export function PcApp({ duo }: { duo: boolean }) {
  const { ui, snapshot, today, actions } = usePantry();
  const layers = useUi((s) => s.layers);
  const view = useUi((s) => s.view);
  const bought = useUi((s) => s.bought);
  const multi = useUi((s) => s.multi);
  const query = useUi((s) => s.query);

  const add = layers.find((l) => l.name === "add");
  const itemLayer = layers.find((l) => l.name === "item");
  const item = snapshot.items.find((i) => i.id === itemLayer?.id);
  const multiItems = multi.flatMap(
    (id) => snapshot.items.find((i) => i.id === id) ?? [],
  );

  const word = query.trim();
  const inventory = useInventory(query);
  const scroll = useCategoryScroll("home", inventory.shownCategories);
  const { toTop, restore } = scroll;
  const sync = useListSync();
  useWheelToSync(scroll.ref, sync);
  usePullToSync(scroll.ref, sync);

  const adding = add !== undefined;
  const canMark = view === "all" && !word;
  const buying = view === "buy" && !word;
  const addQuery = add?.query ?? "";
  const [candidateQuery, setCandidateQuery] = useKept("add", addQuery);
  const candidates = useCandidates(candidateQuery);
  const addScroll = useCategoryScroll("add", candidates.categories);
  const { toTop: addToTop, showPlace, restore: addRestore } = addScroll;
  const place = add?.place;
  useDragSelect(
    addScroll.ref,
    candidates.picked.map((p) => p.key),
    ui.togglePick,
    adding,
  );

  /** 配置が変わって現れた時は、語と位置を引き継ぐ */
  const first = useRef(true);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 候補の画面を開くたびに、渡された語から始める
  useLayoutEffect(() => {
    if (!first.current) setCandidateQuery(addQuery);
  }, [addQuery, adding]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 語を変えたら、先頭から見せる
  useLayoutEffect(() => {
    if (!first.current || !restore()) toTop();
  }, [word]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 開いた時と、語を変えた時だけ動かす
  useLayoutEffect(() => {
    if (first.current && addRestore()) return;
    if (place && !candidateQuery) showPlace(place);
    else addToTop();
  }, [candidateQuery, place]);
  useLayoutEffect(() => {
    first.current = false;
  }, []);

  // Esc で、保存せずに状態の選択を閉じる
  const editing = layers.at(-1)?.name === "item";
  useEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.isComposing) ui.close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, ui]);

  /** 状態の選択を開いている時は、それと入れ替える */
  const go = (layer: Parameters<typeof ui.open>[0]) =>
    itemLayer ? ui.replace(layer) : ui.open(layer);
  const openAdd = (place?: string) => {
    ui.clearMulti();
    go({ name: "add", query: "", place });
  };
  const closeItem = () => {
    if (itemLayer) ui.close();
  };
  const toggleMulti = (id: string) => {
    closeItem();
    ui.toggleMulti(id);
  };
  const toggleBought = (id: string) => {
    const target = snapshot.items.find((i) => i.id === id);
    if (target) actions.toggleBought(target);
  };
  // 買うものの表示では、なぞった品を続けて「買った」にする
  useDragSelect(
    scroll.ref,
    buying ? Object.keys(bought) : multi,
    buying ? toggleBought : toggleMulti,
    (canMark || buying) && !adding,
  );
  const changeView = (next: View) => {
    closeItem();
    toTop();
    ui.setView(next);
  };

  const shopping = buying && Object.keys(bought).length > 0;
  const panel = add
    ? "add"
    : multiItems.length
      ? "multi"
      : item
        ? `item-${item.id}`
        : "empty";

  return (
    <div
      className={cn(
        "fixed inset-0 grid overflow-hidden bg-white pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]",
        duo
          ? "grid-cols-[12.5rem_minmax(0,1fr)_18rem] grid-rows-[4rem_minmax(0,1fr)]"
          : "grid-cols-[14.5rem_minmax(0,1fr)_20rem] grid-rows-[4.5rem_minmax(0,1fr)]",
      )}
    >
      <aside
        className={cn(
          "row-span-2 flex flex-col overflow-hidden border-line border-r bg-side",
          duo ? "px-2 pt-5" : "px-4 pt-6",
        )}
      >
        <h1
          className={cn(
            "h-8.5 shrink-0 whitespace-nowrap pl-2 font-bold",
            duo ? "text-18" : "text-20",
          )}
        >
          {APP_NAME}
        </h1>
        <div className="h-9 shrink-0 pl-2">
          <SyncAlert />
        </div>
        <div className="relative min-h-0 flex-1">
          <AnimatePresence initial={false}>
            <motion.nav
              key={add ? "add" : "inventory"}
              aria-label="分類"
              className="absolute inset-0 overflow-y-auto pb-6"
              initial={{ opacity: 0, x: 14 }}
              animate={{
                opacity: 1,
                x: 0,
                transition: { ...SPRING.move, delay: 0.06 },
              }}
              exit={{ opacity: 0, x: -10, transition: { duration: 0.16 } }}
            >
              {add ? (
                <CategoryRows
                  duo={duo}
                  id="add"
                  heads={["分類", "候補"]}
                  rows={candidates.allCategories.map((c) => ({
                    category: c,
                    count: candidates.remaining.get(c) ?? 0,
                    faded: !candidates.categories.includes(c),
                  }))}
                  current={addScroll.current}
                  onSelect={addScroll.jump}
                />
              ) : (
                <CategoryRows
                  duo={duo}
                  id="inventory"
                  red
                  heads={["分類", "買うもの"]}
                  rows={inventory.allCategories.map((c) => ({
                    category: c,
                    count: inventory.counts.get(c) ?? 0,
                    faded: !inventory.shownCategories.includes(c),
                  }))}
                  current={scroll.current}
                  onSelect={scroll.jump}
                />
              )}
            </motion.nav>
          </AnimatePresence>
        </div>
      </aside>

      <header
        className={cn(
          "col-span-2 flex items-center gap-6 border-line border-b",
          duo ? "px-5" : "pr-8 pl-10",
        )}
      >
        {add ? (
          <SearchBox
            key="add"
            label="候補から探す"
            value={candidateQuery}
            onChange={setCandidateQuery}
          />
        ) : (
          <SearchBox
            key="inventory"
            label="在庫を探す"
            value={query}
            onChange={(q) => {
              closeItem();
              ui.setQuery(q);
            }}
          />
        )}
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          transition={SPRING.press}
          onClick={() => go({ name: "settings" })}
          className="-mr-2.5 ml-auto flex h-10 pointer-coarse:h-11 items-center gap-2 rounded-lg px-2.5 text-15 transition-colors hover:bg-[#f0f0f0]"
        >
          <GearIcon />
          設定
        </motion.button>
      </header>

      <main className="relative min-h-0 overflow-hidden">
        <motion.div
          layoutRoot
          inert={adding}
          initial={false}
          animate={
            adding
              ? { opacity: 0, y: -14, transition: { duration: 0.16 } }
              : {
                  opacity: 1,
                  y: 0,
                  transition: { ...spring(0.46), delay: 0.06 },
                }
          }
          className="absolute inset-0 flex flex-col"
        >
          <div
            className={cn(
              "shrink-0 border-line-strong border-b",
              duo ? "mx-5 py-3" : "mx-10 pt-6 pb-5",
            )}
          >
            {word ? (
              <p
                role="status"
                className="flex h-10 items-center text-14 text-ink-2"
              >
                在庫の中で「{word}」を含む {inventory.items.length}品
              </p>
            ) : (
              <div className={cn(!duo && "w-95")}>
                <ViewSwitch
                  value={view}
                  buy={inventory.buy}
                  due={inventory.due}
                  onChange={changeView}
                />
              </div>
            )}
          </div>
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <SyncStatus sync={sync} />
            <motion.div
              // 一覧を下げている間も、品の位置を正しく測れるようにする
              layoutRoot
              style={{ y: sync.y }}
              className="absolute inset-0"
            >
              <motion.div
                layoutScroll
                {...scroll.scroller}
                className={cn(
                  "absolute inset-0 overflow-y-auto overscroll-contain pt-3.5 pb-24",
                  duo ? "px-5" : "px-10",
                )}
              >
                <PantryList
                  items={inventory.items}
                  counts={
                    view === "due" && !word ? undefined : inventory.headCounts
                  }
                  plus={
                    canMark
                      ? { label: "の食材を追加", onPress: openAdd }
                      : undefined
                  }
                >
                  {(i) => {
                    const marked = multi.includes(i.id);
                    const checked = marked || (buying && !!bought[i.id]);
                    return (
                      <Tile
                        name={i.name}
                        icon={i.icon}
                        state={i.state}
                        due={i.due}
                        today={today}
                        highlight={word}
                        selected={item?.id === i.id || marked}
                        bought={buying && !!bought[i.id]}
                        mark={checked ? "check" : buying ? "ring" : undefined}
                        toggle={buying}
                        onMark={canMark ? () => toggleMulti(i.id) : undefined}
                        onPress={() => {
                          if (buying) actions.toggleBought(i);
                          else if (multi.length) toggleMulti(i.id);
                          else go({ name: "item", id: i.id });
                        }}
                      />
                    );
                  }}
                </PantryList>
                {word && <SearchCandidates word={word} className="w-90" />}
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        <AnimatePresence initial={false}>
          {add && (
            <motion.div
              key="add"
              layoutScroll
              {...addScroll.scroller}
              initial={{ opacity: 0, y: 26 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { ...spring(0.46), delay: 0.06 },
              }}
              exit={{ opacity: 0, y: 20, transition: { duration: 0.16 } }}
              className={cn(
                "absolute inset-0 overflow-y-auto overscroll-contain pb-24",
                duo ? "px-5 pt-4" : "px-10 pt-6",
              )}
            >
              <h2 className="mb-4 font-bold text-20">食材を追加</h2>
              <PantryList
                lead
                items={candidates.items}
                notes={candidates.notes}
                plus={
                  candidateQuery.trim()
                    ? undefined
                    : {
                        label: "に食材を登録",
                        onPress: (place) =>
                          ui.open({ name: "register", place }),
                      }
                }
              >
                {(c) => {
                  const on = candidates.picked.some((p) => p.key === c.key);
                  return (
                    <Tile
                      name={c.name}
                      icon={c.icon}
                      today={today}
                      highlight={candidateQuery}
                      selected={on}
                      mark={on ? "check" : "ring"}
                      toggle
                      onPress={() => ui.togglePick(c.key)}
                    />
                  );
                }}
              </PantryList>
              {candidates.items.length === 0 && (
                <p role="status" className="text-14 text-ink-2">
                  「{candidateQuery.trim()}」に合う候補はありません
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <Toast
          hide={buying}
          className={cn(
            "z-6",
            duo
              ? "inset-x-5 bottom-safe-16"
              : "bottom-7 left-1/2 w-110 -translate-x-1/2",
          )}
        />
      </main>

      <section
        aria-label={add ? "選んだ食材" : "状態を変える"}
        className="flex min-h-0 flex-col border-line border-l"
      >
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <AnimatePresence initial={false}>
            <motion.div
              key={panel}
              layoutScroll
              className={cn(
                "absolute inset-0 overflow-y-auto",
                duo ? "p-5" : "p-6",
              )}
              initial={{ opacity: 0, x: 22 }}
              animate={{
                opacity: 1,
                x: 0,
                transition: { ...SPRING.panel, delay: 0.07 },
              }}
              exit={{ opacity: 0, x: -14, transition: { duration: 0.14 } }}
            >
              {add ? (
                <PickedPanel picked={candidates.picked} />
              ) : multiItems.length ? (
                <MultiPanel items={multiItems} />
              ) : item ? (
                <ItemEditor
                  pc={!duo}
                  item={item}
                  title={(name) => (
                    <h2 className="truncate font-bold text-20">{name}</h2>
                  )}
                  onSave={(state, due) => {
                    ui.close();
                    actions.saveItem(item, state, due);
                  }}
                  onRemove={() => {
                    ui.close();
                    actions.removeItems([item]);
                  }}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>
        {add && (
          <div className={cn("shrink-0 pt-3", duo ? "px-5 pb-3" : "px-6 pb-5")}>
            <TextButton onClick={() => ui.open({ name: "register" })}>
              候補にない食材を登録
            </TextButton>
          </div>
        )}
        <div
          className={cn(
            "shrink-0 border-line border-t",
            duo ? "px-5 pt-3 pb-safe-16" : "px-6 pt-5 pb-6",
          )}
        >
          {add ? (
            <div className="flex gap-2.5">
              <Button variant="sub" className="w-24" onClick={() => ui.close()}>
                やめる
              </Button>
              <AddButton
                count={candidates.picked.length}
                className="flex-1"
                onClick={() => {
                  ui.setQuery("");
                  ui.close();
                  actions.addPicked(AFTER_ADD);
                }}
              />
            </div>
          ) : (
            <div className="relative flex flex-col gap-3">
              <AnimatePresence initial={false} mode="popLayout">
                {shopping && (
                  <motion.div
                    key="finish"
                    initial={{ y: 24, opacity: 0 }}
                    animate={{ y: 0, opacity: 1, transition: SPRING.toast }}
                    exit={{ opacity: 0, transition: EXIT }}
                    className="w-full"
                  >
                    <Button
                      className="w-full"
                      onClick={() => changeView("all")}
                    >
                      買い物を終える
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
              <Button
                // 「決定」や「買い物を終える」が出ている間は、そちらを主にする
                variant={panel === "empty" && !shopping ? "main" : "sub"}
                className="w-full gap-2.5"
                onClick={() => openAdd()}
              >
                <PlusIcon />
                食材を追加
              </Button>
            </div>
          )}
        </div>
      </section>

      <Dialogs duo={duo} />
    </div>
  );
}

function Dialogs({ duo }: { duo: boolean }) {
  const { ui } = usePantry();
  const layer = useUi((s) => s.layers.at(-1));
  const top = layer?.name;
  const close = () => ui.close();
  const open =
    top === "register" ||
    top === "settings" ||
    top === "qr" ||
    top === "delete";
  return (
    <>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="scrim"
            aria-hidden
            className="fixed inset-0 z-40 bg-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.24 } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {layer?.name === "register" && (
          <Dialog
            key="register"
            title="候補にない食材を登録"
            onClose={close}
            className={duo ? "w-190" : "w-140"}
          >
            <div className="px-7 pt-0.5 pb-6">
              <RegisterForm id="register-pc" place={layer.place} pc={!duo} />
              <div className="mt-6 flex justify-end gap-3">
                <Button variant="sub" className="w-30" onClick={close}>
                  やめる
                </Button>
                <Button type="submit" form="register-pc" className="w-50">
                  登録して選ぶ
                </Button>
              </div>
            </div>
          </Dialog>
        )}
        {top === "settings" && (
          <Dialog key="settings" title="設定" onClose={close} className="w-120">
            <div className="px-7 pb-7">
              <SettingsBody
                pc
                onQr={duo ? undefined : () => ui.open({ name: "qr" })}
                onDelete={() => ui.replace({ name: "delete" })}
              />
            </div>
          </Dialog>
        )}
        {top === "qr" && (
          <Dialog
            key="qr"
            title="スマホで開く"
            hideTitle
            onClose={close}
            className="w-100"
          >
            <div className="flex flex-col items-center px-7 pt-5 pb-9">
              <AppQr className="size-60" />
              <p className="mt-5 text-14 text-ink-2">
                スマホのカメラで読み取ってください
              </p>
            </div>
          </Dialog>
        )}
        {top === "delete" && (
          <Dialog
            key="delete"
            plain
            title={DELETE_TITLE}
            onClose={close}
            className="w-110 p-8 text-center"
          >
            <p className="mt-3 text-15 text-ink-2 leading-[1.7]">
              {DELETE_TEXT}
            </p>
            <DeleteActions pc onCancel={close} />
          </Dialog>
        )}
      </AnimatePresence>
    </>
  );
}

function SearchBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={cn(fieldBox, "h-10 pointer-coarse:h-11 w-75")}>
      <SearchIcon className="shrink-0" />
      <input
        type="text"
        autoComplete="off"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(bareInput, "text-15")}
      />
      {value && (
        <button
          type="button"
          aria-label="検索をやめる"
          onClick={() => onChange("")}
          className="-mr-2.5 flex size-7.5 pointer-coarse:size-11 shrink-0 items-center justify-center rounded-lg hover:bg-[#f0f0f0]"
        >
          <CloseIcon />
        </button>
      )}
    </div>
  );
}
