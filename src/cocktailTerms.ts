import type { Language } from './i18n';
import type { DictionaryKey } from './i18n';

type TermKind = 'strength' | 'method' | 'glass';

function normalizeTermKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, ' ');
}

const zhTwStrengthMap: Record<string, string> = {
  strong: '強烈',
  medium: '適中',
  light: '清爽',
};

const zhTwMethodMap: Record<string, string> = {
  build: '直調法',
  stir: '攪拌法',
  shake: '搖盪法',
  muddle: '搗碎法',
  'muddle + stir': '搗碎 + 攪拌',
};

const zhTwGlassMap: Record<string, string> = {
  rock: '古典杯',
  rocks: '古典杯',
  martini: '馬丁尼杯',
  highball: '高球杯',
  coupe: '碟型杯',
  wine: '紅酒杯',
  champagne: '香檳杯',
  julep: '茱麗普杯',
};

const zhTwMaps: Record<TermKind, Record<string, string>> = {
  strength: zhTwStrengthMap,
  method: zhTwMethodMap,
  glass: zhTwGlassMap,
};

const zhTwIngredientMap: Record<string, string> = {
  Absinthe: '艾畢斯',
  Amaretto: '杏仁利口酒',
  'Amaro Nonino': '阿瑪羅諾尼諾',
  'Angostura Bitters': '安格式苦精',
  Aperol: '阿佩羅',
  'Agave Syrup': '龍舌蘭糖漿',
  Bénédictine: '班尼迪克丁',
  Blackberry: '黑莓',
  'Blended Scotch Whisky': '調和式蘇格蘭威士忌',
  Bourbon: '波本威士忌',
  Brandy: '白蘭地',
  Cachaça: '卡夏莎',
  Campari: '金巴利',
  'Candied Ginger': '蜜漬薑片',
  Champagne: '香檳',
  Cherry: '櫻桃',
  'Cherry Heering': '希琳櫻桃利口酒',
  'Coffee Beans': '咖啡豆',
  'Coffee Liqueur': '咖啡利口酒',
  'Cognac Brandy': '干邑白蘭地',
  Cointreau: '君度橙酒',
  Cola: '可樂',
  'Cranberry Juice': '蔓越莓汁',
  Cream: '鮮奶油',
  'Crème de Cassis': '黑醋栗利口酒',
  'Crème de Mûre': '黑莓利口酒',
  'Crème de Violette': '紫羅蘭利口酒',
  'Dark Crème de Cacao': '深色可可利口酒',
  'Dark Rum': '黑蘭姆酒',
  Drambuie: '蜂蜜利口酒',
  'Dry Vermouth': '不甜苦艾酒',
  'Egg White': '蛋白',
  Espresso: '濃縮咖啡',
  Falernum: '法勒諾',
  Gin: '琴酒',
  'Old Tom Gin': '老湯姆琴酒',
  'Ginger Beer': '薑汁汽水',
  'Grapefruit Juice': '葡萄柚汁',
  'Grapefruit Soda': '葡萄柚汽水',
  'Green Chartreuse': '綠色夏翠絲',
  Grenadine: '紅石榴糖漿',
  'Green Grapes': '綠葡萄',
  Honey: '蜂蜜',
  'Islay Scotch Whisky': '艾雷島蘇格蘭威士忌',
  'Lemon Juice': '檸檬汁',
  'Lemon Peel': '檸檬皮捲',
  'Lemon Slice': '檸檬片',
  'Lemon Twist': '檸檬皮捲',
  'Lillet Blanc': '麗葉白香甜酒',
  'Lime Juice': '萊姆汁',
  'Lime Twist': '萊姆皮捲',
  'Lime Wedge': '萊姆角',
  'London Dry Gin': '倫敦乾酒',
  Maraschino: '黑櫻桃利口酒',
  Mezcal: '梅斯卡爾',
  'Mint Leaves': '薄荷葉',
  'Mint Sprig': '薄荷枝',
  Nutmeg: '肉豆蔻',
  Olive: '橄欖',
  'Orange Curaçao': '橙味庫拉索酒',
  'Orange Flower Water': '橙花水',
  'Orange Juice': '柳橙汁',
  'Orange Peel': '橙皮',
  'Orange Slice': '橙片',
  'Orange Twist': '橙皮捲',
  'Orgeat Syrup': '杏仁糖漿',
  'Peychaud’s Bitters': '裴喬氏苦精',
  'Pineapple Juice': '鳳梨汁',
  Pisco: '皮斯可',
  Prosecco: '普羅賽克氣泡酒',
  'Raspberry Syrup': '覆盆莓糖漿',
  'Rye Whisky': '黑麥威士忌',
  Pineapple: '鳳梨',
  Salt: '鹽',
  'Scotch Whisky': '蘇格蘭威士忌',
  'Simple Syrup': '簡易糖漿',
  'Soda Water': '蘇打水',
  Sugar: '砂糖',
  'Sugar Cube': '方糖',
  'Sugar Syrup': '糖漿',
  'Sweet Vermouth': '甜苦艾酒',
  Tequila: '龍舌蘭',
  'Tonic Water': '通寧水',
  'Triple Sec': '橙皮利口酒',
  Vodka: '伏特加',
  'White Rum': '白蘭姆酒',
  'Yellow Chartreuse': '黃色夏翠絲',
};

const cocktailNameKeyMap: Record<string, DictionaryKey> = {
  negroni: 'cocktailNameNegroni',
  'old fashioned': 'cocktailNameOldFashioned',
  'whisky sour': 'cocktailNameWhiskySour',
  boulevardier: 'cocktailNameBoulevardier',
  'mai tai': 'cocktailNameMaiTai',
  caipirinha: 'cocktailNameCaipirinha',
  sazerac: 'cocktailNameSazerac',
  'black russian': 'cocktailNameBlackRussian',
  americano: 'cocktailNameAmericano',
  bramble: 'cocktailNameBramble',
  penicillin: 'cocktailNamePenicillin',
  'rusty nail': 'cocktailNameRustyNail',
  'white russian': 'cocktailNameWhiteRussian',
  godfather: 'cocktailNameGodfather',
  daiquiri: 'cocktailNameDaiquiri',
  margarita: 'cocktailNameMargarita',
  martini: 'cocktailNameMartini',
  cosmopolitan: 'cocktailNameCosmopolitan',
  'espresso martini': 'cocktailNameEspressoMartini',
  vesper: 'cocktailNameVesper',
  'gin tonic': 'cocktailNameGinTonic',
  mojito: 'cocktailNameMojito',
  'tom collins': 'cocktailNameTomCollins',
  paloma: 'cocktailNamePaloma',
  "dark 'n' stormy": 'cocktailNameDarkNStormy',
  'dark n stormy': 'cocktailNameDarkNStormy',
  'singapore sling': 'cocktailNameSingaporeSling',
  'gin fizz': 'cocktailNameGinFizz',
  'rum punch': 'cocktailNameRumPunch',
  'el diablo': 'cocktailNameElDiablo',
  'ramos gin fizz': 'cocktailNameRamosGinFizz',
  'tequila sunrise': 'cocktailNameTequilaSunrise',
  'cuba libre': 'cocktailNameCubaLibre',
  manhattan: 'cocktailNameManhattan',
  sidecar: 'cocktailNameSidecar',
  'pisco sour': 'cocktailNamePiscoSour',
  'clover club': 'cocktailNameCloverClub',
  'moscow mule': 'cocktailNameMoscowMule',
  'paper plane': 'cocktailNamePaperPlane',
  'hemingway daiquiri': 'cocktailNameHemingwayDaiquiri',
  'corpse reviver no.2': 'cocktailNameCorpseReviverNo2',
  "bee's knees": 'cocktailNameBeesKnees',
  'brandy alexander': 'cocktailNameBrandyAlexander',
  aviation: 'cocktailNameAviation',
  'last word': 'cocktailNameLastWord',
  'blood and sand': 'cocktailNameBloodAndSand',
  southside: 'cocktailNameSouthside',
  'aperol spritz': 'cocktailNameAperolSpritz',
  'french 75': 'cocktailNameFrench75',
  'kir royale': 'cocktailNameKirRoyale',
  'mint julep': 'cocktailNameMintJulep',
  'hotel nacional special': 'cocktailNameHotelNacionalSpecial',
  "queen's park swizzle": 'cocktailNameQueensParkSwizzle',
  'chartreuse swizzle': 'cocktailNameChartreuseSwizzle',
  enzoni: 'cocktailNameEnzoni',
  'jungle bird': 'cocktailNameJungleBird',
  'monte cassino': 'cocktailNameMonteCassino',
  'naked and famous': 'cocktailNameNakedAndFamous',
  'oaxaca old fashioned': 'cocktailNameOaxacaOldFashioned',
  'trinidad sour': 'cocktailNameTrinidadSour',
  'vieux carré': 'cocktailNameVieuxCarre',
  'vieux carre': 'cocktailNameVieuxCarre',
};

export function localizeCocktailTerm(
  language: Language,
  kind: TermKind,
  value: string | null | undefined,
): string | null | undefined {
  if (!value || language !== 'zh-TW') return value;

  const mapped = zhTwMaps[kind][normalizeTermKey(value)];
  return mapped || value;
}

export function localizeIngredientName(
  language: Language,
  value: string | null | undefined,
): string {
  if (!value) return '';
  if (language !== 'zh-TW') return value;

  const direct = zhTwIngredientMap[value];
  if (direct) return direct;

  const key = normalizeTermKey(value);
  const found = Object.entries(zhTwIngredientMap).find(
    ([name]) => normalizeTermKey(name) === key,
  );
  return found?.[1] || value;
}

export function localizeCocktailName(
  language: Language,
  value: string | null | undefined,
  t: (key: DictionaryKey) => string,
): string {
  if (!value) return '';
  if (language === 'en') return value;

  const key = cocktailNameKeyMap[normalizeTermKey(value)];
  if (!key) return value;
  return t(key);
}
