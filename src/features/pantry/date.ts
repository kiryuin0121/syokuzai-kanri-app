const JST = "Asia/Tokyo";
const ymd = new Intl.DateTimeFormat("sv-SE", { timeZone: JST });
const hm = new Intl.DateTimeFormat("ja-JP", {
  timeZone: JST,
  hour: "numeric",
  minute: "2-digit",
  hourCycle: "h23",
});

/** 期限が近いとみなす日数 */
export const DUE_SOON_DAYS = 3;

/** 日本時間の日付（YYYY-MM-DD）。サーバーと画面で同じ日になるように固定する */
export const toDay = (date: Date | string | number) =>
  ymd.format(new Date(date));

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export const shortDate = (day: string) => {
  const [, m, d] = day.split("-");
  return `${Number(m)}/${Number(d)}`;
};

export function isDueSoon(due: string | null, today: string) {
  return due !== null && daysBetween(today, due) <= DUE_SOON_DAYS;
}

/** 3日以内は「あと n日」、それより先は「12/25」 */
export function dueLabel(due: string, today: string) {
  const n = daysBetween(today, due);
  if (n < 0) return "期限切れ";
  if (n === 0) return "今日まで";
  return n <= DUE_SOON_DAYS ? `あと${n}日` : shortDate(due);
}

/** 最近変えた品の時刻。直後は「今」、当日は時刻、それより前は「昨日」か日付 */
export function whenLabel(at: string, now: number) {
  if (now - Date.parse(at) < 60_000) return "今";
  const day = toDay(at);
  const diff = daysBetween(day, toDay(now));
  if (diff <= 0) return hm.format(new Date(at));
  return diff === 1 ? "昨日" : shortDate(day);
}

export function syncedLabel(at: number, now: number) {
  const day = toDay(at);
  const head = day === toDay(now) ? "今日" : shortDate(day);
  return `最後：${head} ${hm.format(new Date(at))}`;
}
