/** 一覧の箱の中の、見出しや品の位置を測る */

export const rem = () =>
  Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

/** 箱の中身の先頭からの位置。並びが動いている途中でも、落ち着いた後の位置が分かるように offsetTop で測る */
export function offsetIn(box: HTMLElement, el: HTMLElement) {
  let top = 0;
  for (
    let e: Element | null = el;
    e instanceof HTMLElement && e !== box;
    e = e.offsetParent
  ) {
    top += e.offsetTop;
  }
  return top;
}

/** 分類の見出し。消えていく途中のものは数えない */
export const sectionsIn = (box: HTMLElement, categories: string[]) =>
  [...box.querySelectorAll<HTMLElement>("[data-category]")].filter((s) =>
    categories.includes(s.dataset.category ?? ""),
  );

/** 分類の先頭を見せる時の、スクロールの位置 */
export function topOfCategory(
  box: HTMLElement,
  categories: string[],
  category: string,
) {
  const list = sectionsIn(box, categories);
  const el = list.find((s) => s.dataset.category === category);
  if (!el) return null;
  if (el === list[0]) return 0;
  const end = box.scrollHeight - box.clientHeight;
  return Math.min(offsetIn(box, el) - rem() / 2, end);
}

/** 小分類（placeKey の値）の位置。分類の最初の小分類か、なければ null */
export function topOfPlace(
  box: HTMLElement,
  categories: string[],
  place: string,
) {
  const [category] = place.split("\n");
  const groups =
    sectionsIn(box, categories)
      .find((s) => s.dataset.category === category)
      ?.querySelectorAll<HTMLElement>("[data-place]") ?? [];
  const at = [...groups].findIndex((g) => g.dataset.place === place);
  return at > 0 ? offsetIn(box, groups[at]) : null;
}

/** 今見えている分類 */
export function categoryAt(box: HTMLElement, categories: string[]) {
  const list = sectionsIn(box, categories);
  const passed = list.filter(
    (s) => offsetIn(box, s) - box.scrollTop < box.clientHeight * 0.18,
  );
  return (passed.at(-1) ?? list[0])?.dataset.category;
}
