// 撮った画面を、PR に載せる形に並べる。横長の画面は、文字が読めるよう大きく載せる。
// 使い方: node scripts/ci/image-list.mjs <画像のフォルダ> <公開した場所の URL>。画像がなければ何も書かない
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const DEVICES = { sp: "スマホ", duo: "iPhone Duo", pc: "PC" };

/** PNG の先頭に書かれた、幅と高さを比べる。途中で切れた画像は、横長とみなさない */
const isWide = (png) =>
  png.length >= 24 && png.readUInt32BE(16) > png.readUInt32BE(20);

/**
 * @param {string} dir
 * @param {string} base
 */
export function listImages(dir, base) {
  const names = readdirSync(dir)
    .filter((file) => file.endsWith(".after.png"))
    .map((file) => file.slice(0, -".after.png".length))
    .sort();
  const tall = [];
  const wide = [];
  for (const name of names) {
    const img = (kind, width) =>
      `<img src="${base}/${name}.${kind}.png" width="${width}">`;
    const title = `${DEVICES[name.split("-")[0]] ?? ""} ${name}`.trim();
    const isNew = !existsSync(join(dir, `${name}.before.png`));
    if (isWide(readFileSync(join(dir, `${name}.after.png`)))) {
      const before = isNew ? "新しい画面" : `変更前\n\n${img("before", 800)}`;
      wide.push(`### ${title}\n\n${before}\n\n変更後\n\n${img("after", 800)}`);
    } else {
      const before = isNew ? "（新しい画面）" : img("before", 300);
      tall.push(`| ${title} | ${before} | ${img("after", 300)} |`);
    }
  }
  if (tall.length) {
    tall.unshift("| 画面 | 変更前 | 変更後 |", "|---|---|---|");
  }
  return [tall.join("\n"), ...wide].filter(Boolean).join("\n\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [dir, base] = process.argv.slice(2);
  const text = listImages(dir, base);
  if (text) console.log(text);
}
