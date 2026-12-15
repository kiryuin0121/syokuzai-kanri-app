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
      "kyabetsu キャベツ きゃべつ|lettuce レタス れたす|horenso ほうれん草 ほうれんそう|negi ねぎ ねぎ|hakusai はくさい はくさい|komatsuna 小松菜 こまつな|mizuna 水菜 みずな|nira にら にら|aonegi 青ねぎ あおねぎ|shungiku 春菊 しゅんぎく|chingensai チンゲン菜 ちんげんさい",
    ],
    [
      "野菜",
      "実もの",
      "tomato トマト とまと|piman ピーマン ぴーまん|nasu なす なす|kyuri きゅうり きゅうり|minitomato ミニトマト みにとまと|paprika パプリカ ぱぷりか|kabocha かぼちゃ かぼちゃ|zucchini ズッキーニ ずっきーに|okra オクラ おくら|broccoli ブロッコリー ぶろっこりー|cauliflower カリフラワー かりふらわー|asparagus アスパラガス あすぱらがす|ingen さやいんげん さやいんげん|edamame えだまめ えだまめ|corn とうもろこし とうもろこし",
    ],
    [
      "野菜",
      "きのこ",
      "shimeji しめじ しめじ|enoki えのき えのき|shiitake しいたけ しいたけ|maitake まいたけ まいたけ|eringi エリンギ えりんぎ",
    ],
    [
      "野菜",
      "香味",
      "shoga しょうが しょうが|ninniku にんにく にんにく|oba 大葉 おおば|myoga みょうが みょうが|parsley パセリ ぱせり",
    ],
    [
      "野菜",
      "その他",
      "moyashi もやし もやし|cutyasai カット野菜 かっとやさい",
    ],
    [
      "果物",
      null,
      "banana バナナ ばなな|ringo りんご りんご|kiwi キウイ きうい|orange オレンジ おれんじ|grapefruit グレープフルーツ ぐれーぷふるーつ|avocado アボカド あぼかど|pineapple パイナップル ぱいなっぷる|lemon レモン れもん",
    ],
    [
      "魚介",
      "青魚",
      "aji あじ あじ|saba さば さば|iwashi いわし いわし|sanma さんま さんま|buri ぶり ぶり|kajiki かじき かじき",
    ],
    [
      "魚介",
      "白身",
      "tara たら たら|sake さけ さけ|tai たい たい|karei かれい かれい",
    ],
    ["魚介", "赤身", "maguro まぐろ まぐろ|katsuo かつお かつお"],
    [
      "魚介",
      "貝",
      "asari あさり あさり|kaki かき かき|hotate ほたて ほたて|shijimi しじみ しじみ",
    ],
    ["魚介", "えび・いか・たこ", "ebi えび えび|ika いか いか|tako たこ たこ"],
    [
      "魚介",
      "塩干・魚卵",
      "shiozake 塩さけ しおさけ|shiosaba 塩さば しおさば|hoshiaji 干しあじ ほしあじ|shishamo ししゃも ししゃも|shirasu しらす しらす|tarako たらこ たらこ|ikura いくら いくら",
    ],
    [
      "肉",
      "鶏",
      "torimomo 鶏もも とりもも|torimune 鶏むね とりむね|sasami ささみ ささみ|tebasaki 手羽先 てばさき|torihiki 鶏ひき肉 とりひきにく",
    ],
    [
      "肉",
      "豚",
      "butabara 豚ばら ぶたばら|butakoma 豚こま ぶたこま|butarosu 豚ロース ぶたろーす|butahiki 豚ひき肉 ぶたひきにく|butakata 豚肩ロース ぶたかたろーす",
    ],
    [
      "肉",
      "牛",
      "gyukoma 牛こま ぎゅうこま|gyukiri 牛切り落とし ぎゅうきりおとし|gyusteak 牛ステーキ用 ぎゅうすてーきよう|gyuhiki 牛ひき肉 ぎゅうひきにく",
    ],
    ["肉", "合いびき", "aibiki 合いびき肉 あいびきにく"],
    [
      "肉",
      "加工品",
      "ham ハム はむ|bacon ベーコン べーこん|sausage ソーセージ そーせーじ|ajitsuke 味付け肉 あじつけにく|saladchicken サラダチキン さらだちきん",
    ],
    [
      "卵・乳製品",
      null,
      "tamago 卵 たまご|gyunyu 牛乳 ぎゅうにゅう|yogurt ヨーグルト よーぐると|cheese チーズ ちーず|butter バター ばたー|slicecheese スライスチーズ すらいすちーず|namacream 生クリーム なまくりーむ|tonyu 豆乳 とうにゅう",
    ],
    [
      "大豆製品・こんにゃく",
      null,
      "tofu 豆腐 とうふ|natto 納豆 なっとう|aburaage 油揚げ あぶらあげ|atsuage 厚揚げ あつあげ|konnyaku こんにゃく こんにゃく|shirataki しらたき しらたき",
    ],
    [
      "練り物",
      null,
      "chikuwa ちくわ ちくわ|kamaboko かまぼこ かまぼこ|satsumaage さつま揚げ さつまあげ|hanpen はんぺん はんぺん",
    ],
    [
      "主食",
      null,
      "kome 米 こめ|gohan パックごはん ぱっくごはん|reitogohan 冷凍ごはん れいとうごはん|shokupan 食パン しょくぱん|rollpan ロールパン ろーるぱん|udon うどん うどん|reitoudon 冷凍うどん れいとううどん|somen そうめん そうめん|spaghetti スパゲッティ すぱげってぃ|chukamen 中華麺 ちゅうかめん|soba そば そば|mochi もち もち|cereal シリアル しりある",
    ],
    [
      "乾物・海藻・漬物",
      null,
      "hoshishiitake 干ししいたけ ほししいたけ|nori のり のり|wakame わかめ わかめ|kombu こんぶ こんぶ|hijiki ひじき ひじき|katsuobushi かつお節 かつおぶし|umeboshi 梅干し うめぼし|takuan だいこん漬 だいこんづけ|kimchi キムチ きむち|tsukudani 昆布つくだ煮 こんぶつくだに|tsunakan ツナ・さば缶 つなさばかん|tomatokan トマト缶 とまとかん",
    ],
    [
      "冷凍",
      null,
      "gyoza ぎょうざ ぎょうざ|hamburg ハンバーグ はんばーぐ|croquette コロッケ ころっけ|reitoyasai 冷凍野菜 れいとうやさい",
    ],
    [
      "調味料・油・粉",
      null,
      "shoyu しょうゆ しょうゆ|miso みそ みそ|mayonnaise マヨネーズ まよねーず|ketchup ケチャップ けちゃっぷ|sato 砂糖 さとう|shio 塩 しお|abura 油 あぶら|gomaabura ごま油 ごまあぶら|oliveoil オリーブ油 おりーぶゆ|margarine マーガリン まーがりん|su 酢 す|sauce ソース そーす|dressing ドレッシング どれっしんぐ|mirin みりん みりん|ryorishu 料理酒 りょうりしゅ|mentsuyu めんつゆ めんつゆ|yakinikutare 焼肉のたれ やきにくのたれ|dashi だしの素 だしのもと|torigara 鶏がらスープ とりがらすーぷ|curry カレールウ かれーるう|awase 合わせ調味料 あわせちょうみりょう|pastasauce パスタソース ぱすたそーす|kosho こしょう こしょう|komugiko 小麦粉 こむぎこ|katakuriko 片栗粉 かたくりこ|panko パン粉 ぱんこ|jam ジャム じゃむ",
    ],
    [
      "飲料",
      null,
      "ryokucha 緑茶 りょくちゃ|kocha 紅茶 こうちゃ|coffee コーヒー豆 こーひーまめ|instantcoffee 即席コーヒー いんすたんとこーひー|chainryo お茶飲料 おちゃいんりょう|fruitjuice 果実ジュース かじつじゅーす|yasaijuice 野菜ジュース やさいじゅーす|mineralwater ミネラル水 みねらるうぉーたー|nyusankin 乳酸菌飲料 にゅうさんきんいんりょう",
    ],
  ];

/** 絵のある食材 */
export const ICONS =
  "abura aburaage aibiki aji asari avocado bacon banana broccoli butabara butahiki butakoma butarosu butter cheese chikuwa daikon ebi enoki gobo gohan grapefruit gyoza gyukoma gyunyu hakusai ham horenso iwashi jagaimo kabocha kamaboko karei katsuo ketchup kiwi komatsuna kome kyabetsu kyuri lemon lettuce maguro mayonnaise mentsuyu miso moyashi nasu natto negi ninjin ninniku orange piman pineapple ringo ryokucha saba sake sanma sasami sato satsumaimo sausage shiitake shimeji shio shoga shokupan shoyu spaghetti tai tamago tamanegi tara tebasaki tofu tomato tomatokan tonyu torimomo torimune udon yogurt".split(
    " ",
  );
const iconSet = new Set(ICONS);

export type CatalogItem = {
  id: string;
  name: string;
  reading: string;
  icon: string | null;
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
        icon: iconSet.has(id) ? id : null,
        category,
        subcategory,
      };
    }),
);

export const CATALOG_BY_ID = new Map(CATALOG.map((c) => [c.id, c]));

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
