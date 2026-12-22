/**
 * アプリが用意する食材の候補。並びは、そのまま画面の並びになる。
 * 1品は「id 表示名 読み」。id は絵のファイル名（public/icons/{id}.webp）を兼ねる。
 */
const SOURCE: [category: string, subcategory: string | null, items: string][] =
  [
    [
      "野菜",
      "根もの・いも",
      "ninjin にんじん にんじん|daikon だいこん だいこん|jagaimo じゃがいも じゃがいも|tamanegi たまねぎ たまねぎ|gobo ごぼう ごぼう|satsumaimo さつまいも さつまいも|renkon れんこん れんこん|satoimo さといも さといも|nagaimo ながいも ながいも|kabu かぶ かぶ",
    ],
    [
      "野菜",
      "葉もの",
      "kyabetsu キャベツ きゃべつ|lettuce レタス れたす|horenso ほうれん草 ほうれんそう|negi ねぎ ねぎ|hakusai はくさい はくさい|komatsuna 小松菜 こまつな|mizuna 水菜 みずな|nira にら にら|aonegi 青ねぎ あおねぎ|shungiku 春菊 しゅんぎく|chingensai チンゲン菜 ちんげんさい|tomyo 豆苗 とうみょう|mitsuba 三つ葉 みつば|celery セロリ せろり|babyleaf ベビーリーフ べびーりーふ",
    ],
    [
      "野菜",
      "実もの",
      "tomato トマト とまと|piman ピーマン ぴーまん|nasu なす なす|kyuri きゅうり きゅうり|minitomato ミニトマト みにとまと|paprika パプリカ ぱぷりか|kabocha かぼちゃ かぼちゃ|zucchini ズッキーニ ずっきーに|okra オクラ おくら|broccoli ブロッコリー ぶろっこりー|cauliflower カリフラワー かりふらわー|asparagus アスパラガス あすぱらがす|ingen さやいんげん さやいんげん|edamame えだまめ えだまめ|corn とうもろこし とうもろこし|shishito ししとう ししとう|kinusaya 絹さや きぬさや|snap スナップえんどう すなっぷえんどう|goya ゴーヤ ごーや",
    ],
    [
      "野菜",
      "きのこ",
      "shimeji しめじ しめじ|enoki えのき えのき|shiitake しいたけ しいたけ|maitake まいたけ まいたけ|eringi エリンギ えりんぎ|nameko なめこ なめこ|mushroom マッシュルーム まっしゅるーむ",
    ],
    [
      "野菜",
      "香味",
      "shoga しょうが しょうが|ninniku にんにく にんにく|oba 大葉 おおば|myoga みょうが みょうが|parsley パセリ ぱせり",
    ],
    [
      "野菜",
      "その他",
      "moyashi もやし もやし|cutyasai カット野菜 かっとやさい|reitoyasai 冷凍野菜 れいとうやさい|takenoko たけのこ水煮 たけのこみずに",
    ],
    [
      "果物",
      "通年",
      "banana バナナ ばなな|ringo りんご りんご|kiwi キウイ きうい|orange オレンジ おれんじ|grapefruit グレープフルーツ ぐれーぷふるーつ|avocado アボカド あぼかど|pineapple パイナップル ぱいなっぷる|lemon レモン れもん|reitofruit 冷凍フルーツ れいとうふるーつ",
    ],
    [
      "果物",
      "季節",
      "ichigo いちご いちご|mikan みかん みかん|budo ぶどう ぶどう|momo もも もも|nashi なし なし|persimmon 柿 かき|suika すいか すいか|melon メロン めろん|sakuranbo さくらんぼ さくらんぼ|blueberry ブルーベリー ぶるーべりー",
    ],
    [
      "魚介",
      "青魚",
      "aji あじ あじ|saba さば さば|iwashi いわし いわし|sanma さんま さんま|buri ぶり ぶり|kajiki かじき かじき|sawara さわら さわら",
    ],
    [
      "魚介",
      "白身",
      "tara たら たら|sake さけ さけ|tai たい たい|karei かれい かれい",
    ],
    [
      "魚介",
      "赤身・刺身",
      "maguro まぐろ まぐろ|katsuo かつお かつお|salmon サーモン さーもん|sashimi 刺身 さしみ",
    ],
    [
      "魚介",
      "貝",
      "asari あさり あさり|kaki かき かき|hotate ほたて ほたて|shijimi しじみ しじみ",
    ],
    [
      "魚介",
      "えび・いか・たこ",
      "ebi えび えび|mukiebi むきえび むきえび|ika いか いか|tako たこ たこ",
    ],
    [
      "魚介",
      "塩干・魚卵",
      "shiozake 塩さけ しおさけ|shiosaba 塩さば しおさば|hoshiaji 干しあじ ほしあじ|hokke ほっけ ほっけ|shishamo ししゃも ししゃも|shirasu しらす しらす|tarako たらこ たらこ|mentaiko 明太子 めんたいこ|ikura いくら いくら|unagi うなぎ うなぎ",
    ],
    [
      "肉",
      "鶏",
      "torimomo 鶏もも とりもも|torimune 鶏むね とりむね|sasami ささみ ささみ|tebasaki 手羽先 てばさき|tebamoto 手羽元 てばもと|torihiki 鶏ひき肉 とりひきにく|sunagimo 砂肝 すなぎも|torireba 鶏レバー とりればー",
    ],
    [
      "肉",
      "豚",
      "butabara 豚ばら ぶたばら|butakoma 豚こま ぶたこま|butarosu 豚ロース ぶたろーす|butahiki 豚ひき肉 ぶたひきにく|butakata 豚肩ロース ぶたかたろーす|butahire 豚ヒレ ぶたひれ|tonkatsu とんかつ用 とんかつよう",
    ],
    [
      "肉",
      "牛",
      "gyukoma 牛こま ぎゅうこま|gyukiri 牛切り落とし ぎゅうきりおとし|gyuusugiri 牛薄切り ぎゅううすぎり|gyusteak 牛ステーキ用 ぎゅうすてーきよう|yakiniku 焼肉用 やきにくよう|gyuhiki 牛ひき肉 ぎゅうひきにく|gyutan 牛タン ぎゅうたん",
    ],
    ["肉", "合いびき", "aibiki 合いびき肉 あいびきにく"],
    [
      "肉",
      "加工品",
      "ham ハム はむ|bacon ベーコン べーこん|sausage ソーセージ そーせーじ|yakibuta 焼き豚 やきぶた|ajitsuke 味付け肉 あじつけにく|saladchicken サラダチキン さらだちきん",
    ],
    [
      "卵・乳製品",
      null,
      "tamago 卵 たまご|uzura うずらの卵 うずらのたまご|gyunyu 牛乳 ぎゅうにゅう|yogurt ヨーグルト よーぐると|nomuyogurt 飲むヨーグルト のむよーぐると|cheese チーズ ちーず|slicecheese スライスチーズ すらいすちーず|pizzacheese ピザ用チーズ ぴざようちーず|konacheese 粉チーズ こなちーず|creamcheese クリームチーズ くりーむちーず|butter バター ばたー|namacream 生クリーム なまくりーむ|tonyu 豆乳 とうにゅう",
    ],
    [
      "大豆製品・こんにゃく",
      null,
      "tofu 豆腐 とうふ|natto 納豆 なっとう|aburaage 油揚げ あぶらあげ|atsuage 厚揚げ あつあげ|ganmo がんもどき がんもどき|daizumizuni 大豆水煮 だいずみずに|okara おから おから|konnyaku こんにゃく こんにゃく|shirataki しらたき しらたき",
    ],
    [
      "練り物",
      null,
      "chikuwa ちくわ ちくわ|kamaboko かまぼこ かまぼこ|satsumaage さつま揚げ さつまあげ|hanpen はんぺん はんぺん|kanikama かにかま かにかま|gyoniku 魚肉ソーセージ ぎょにくそーせーじ|tsumire つみれ つみれ",
    ],
    [
      "主食",
      "米",
      "kome 米 こめ|gohan パックごはん ぱっくごはん|reitogohan 冷凍ごはん れいとうごはん",
    ],
    [
      "主食",
      "パン",
      "shokupan 食パン しょくぱん|rollpan ロールパン ろーるぱん|jam ジャム じゃむ|hachimitsu はちみつ はちみつ",
    ],
    [
      "主食",
      "麺",
      "udon うどん うどん|reitoudon 冷凍うどん れいとううどん|somen そうめん そうめん|soba そば そば|chukamen 中華麺 ちゅうかめん|yakisoba 焼きそば麺 やきそばめん|fukuromen 袋麺 ふくろめん|cupmen カップ麺 かっぷめん|spaghetti スパゲッティ すぱげってぃ|macaroni マカロニ まかろに",
    ],
    [
      "主食",
      "その他",
      "mochi もち もち|cereal シリアル しりある|oatmeal オートミール おーとみーる|gyozakawa ぎょうざの皮 ぎょうざのかわ|harumakikawa 春巻きの皮 はるまきのかわ",
    ],
    [
      "乾物・漬物",
      "乾物",
      "hoshishiitake 干ししいたけ ほししいたけ|nori のり のり|wakame わかめ わかめ|kombu こんぶ こんぶ|hijiki ひじき ひじき|katsuobushi かつお節 かつおぶし|niboshi 煮干し にぼし|sakuraebi 桜えび さくらえび|kiriboshi 切り干し大根 きりぼしだいこん|harusame 春雨 はるさめ|fu 麩 ふ|koyadofu 高野豆腐 こうやどうふ|goma ごま ごま",
    ],
    [
      "乾物・漬物",
      "ナッツ",
      "kurumi くるみ くるみ|almond アーモンド あーもんど",
    ],
    [
      "乾物・漬物",
      "漬物・ご飯のおとも",
      "umeboshi 梅干し うめぼし|takuan だいこん漬 だいこんづけ|hakusaizuke 白菜漬 はくさいづけ|kimchi キムチ きむち|benishoga 紅しょうが べにしょうが|rakkyo らっきょう らっきょう|tsukudani 昆布つくだ煮 こんぶつくだに|shiokombu 塩昆布 しおこんぶ|furikake ふりかけ ふりかけ",
    ],
    [
      "缶詰",
      null,
      "tsunakan ツナ缶 つなかん|sabakan さば缶 さばかん|tomatokan トマト缶 とまとかん|cornkan コーン缶 こーんかん|fruitkan フルーツ缶 ふるーつかん|coconutmilk ココナッツミルク ここなっつみるく",
    ],
    [
      "冷凍食品",
      null,
      "gyoza ぎょうざ ぎょうざ|hamburg ハンバーグ はんばーぐ|croquette コロッケ ころっけ|karaage から揚げ からあげ|reitopasta 冷凍パスタ れいとうぱすた|reitochahan 冷凍チャーハン れいとうちゃーはん",
    ],
    [
      "調味料・油・粉",
      "基本",
      "shoyu しょうゆ しょうゆ|miso みそ みそ|sato 砂糖 さとう|shio 塩 しお|su 酢 す|mirin みりん みりん|ryorishu 料理酒 りょうりしゅ",
    ],
    [
      "調味料・油・粉",
      "たれ・ソース",
      "mayonnaise マヨネーズ まよねーず|ketchup ケチャップ けちゃっぷ|sauce ソース そーす|dressing ドレッシング どれっしんぐ|ponzu ポン酢 ぽんず|mentsuyu めんつゆ めんつゆ|shirodashi 白だし しろだし|yakinikutare 焼肉のたれ やきにくのたれ|oyster オイスターソース おいすたーそーす|tobanjan 豆板醤 とうばんじゃん|kochujan コチュジャン こちゅじゃん|awase 合わせ調味料 あわせちょうみりょう|pastasauce パスタソース ぱすたそーす",
    ],
    [
      "調味料・油・粉",
      "だし・スープ・ルウ",
      "dashi だしの素 だしのもと|torigara 鶏がらスープ とりがらすーぷ|consomme コンソメ こんそめ|chukadashi 中華だし ちゅうかだし|sokusekisoup 即席スープ そくせきすーぷ|curry カレールウ かれーるう",
    ],
    [
      "調味料・油・粉",
      "油",
      "abura 油 あぶら|gomaabura ごま油 ごまあぶら|oliveoil オリーブ油 おりーぶゆ|margarine マーガリン まーがりん",
    ],
    [
      "調味料・油・粉",
      "粉",
      "komugiko 小麦粉 こむぎこ|katakuriko 片栗粉 かたくりこ|panko パン粉 ぱんこ|hotcakemix ホットケーキミックス ほっとけーきみっくす",
    ],
    [
      "調味料・油・粉",
      "香辛料・チューブ",
      "kosho こしょう こしょう|shichimi 七味 しちみ|currypowder カレー粉 かれーこ|wasabi わさび わさび|karashi からし からし|shogatube しょうがチューブ しょうがちゅーぶ|ninnikutube にんにくチューブ にんにくちゅーぶ",
    ],
    [
      "飲料",
      null,
      "ryokucha 緑茶 りょくちゃ|hojicha ほうじ茶 ほうじちゃ|mugicha 麦茶 むぎちゃ|kocha 紅茶 こうちゃ|coffee コーヒー豆 こーひーまめ|instantcoffee 即席コーヒー いんすたんとこーひー|cocoa ココア ここあ|chainryo お茶飲料 おちゃいんりょう|fruitjuice 果実ジュース かじつじゅーす|yasaijuice 野菜ジュース やさいじゅーす|mineralwater ミネラル水 みねらるうぉーたー|tansansui 炭酸水 たんさんすい|sportsdrink スポーツドリンク すぽーつどりんく|nyusankin 乳酸菌飲料 にゅうさんきんいんりょう",
    ],
  ];

export type CatalogItem = {
  id: string;
  name: string;
  reading: string;
  icon: string;
  category: string;
  subcategory: string | null;
};

export const CATALOG: CatalogItem[] = SOURCE.flatMap(
  ([category, subcategory, items]) =>
    items.split("|").map((line) => {
      const [id, name, reading] = line.split(" ");
      return {
        id,
        name,
        reading,
        icon: id,
        category,
        subcategory,
      };
    }),
);

export const CATALOG_BY_ID = new Map(CATALOG.map((c) => [c.id, c]));

/** 登録で選べる絵 */
export const ICONS = CATALOG.map((c) => c.icon);

/** 分類を見直す前の分類。自分で登録した品は、ここから今の分類へ移して表す */
const MOVED_PLACES = new Map(
  (
    [
      ["果物", "果物", "通年"],
      ["主食", "主食", "その他"],
      ["冷凍", "冷凍食品", null],
      ["乾物・海藻・漬物", "乾物・漬物", "乾物"],
      ["調味料・油・粉", "調味料・油・粉", "基本"],
    ] as const
  ).map(([from, category, subcategory]) => [
    placeKey({ category: from, subcategory: null }),
    { category, subcategory },
  ]),
);

/** 候補の品の絵と分類は、保存した値ではなく目録で決める */
export const withCatalog = <
  T extends {
    candidateId: string | null;
    icon: string | null;
    category: string;
    subcategory: string | null;
  },
>(
  item: T,
): T => {
  const c = CATALOG_BY_ID.get(item.candidateId ?? "");
  if (c) {
    return {
      ...item,
      icon: c.icon,
      category: c.category,
      subcategory: c.subcategory,
    };
  }
  return { ...item, ...MOVED_PLACES.get(placeKey(item)) };
};

/** 大分類の順 */
export const CATEGORIES = [...new Set(SOURCE.map(([c]) => c))];

/** 登録で選べる分類。画面の並びと同じ順 */
export const PLACES = SOURCE.map(([category, subcategory]) => ({
  category,
  subcategory,
  label: subcategory ? `${category} / ${subcategory}` : category,
}));

const placeOrder = new Map(PLACES.map((p, i) => [placeKey(p), i]));
const catalogOrder = new Map(CATALOG.map((c, i) => [c.id, i]));

export function placeKey(p: { category: string; subcategory: string | null }) {
  return `${p.category}\n${p.subcategory ?? ""}`;
}

export function isPlace(p: { category: string; subcategory: string | null }) {
  return placeOrder.has(placeKey(p));
}

type Sortable = {
  category: string;
  subcategory: string | null;
  candidateId: string | null;
  createdAt: string;
};

/** 分類の順 → 候補の順 → 自分で登録した品（登録した順） */
export function compareItems(a: Sortable, b: Sortable) {
  const place =
    (placeOrder.get(placeKey(a)) ?? 999) - (placeOrder.get(placeKey(b)) ?? 999);
  if (place) return place;
  const order =
    (catalogOrder.get(a.candidateId ?? "") ?? 999) -
    (catalogOrder.get(b.candidateId ?? "") ?? 999);
  return order || a.createdAt.localeCompare(b.createdAt);
}
