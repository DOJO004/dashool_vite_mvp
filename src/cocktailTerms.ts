import type { Language } from './i18n';

type TermKind = 'strength' | 'method' | 'glass';

function normalizeTermKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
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

export function localizeCocktailTerm(
  language: Language,
  kind: TermKind,
  value: string | null | undefined,
): string | null | undefined {
  if (!value || language !== 'zh-TW') return value;

  const mapped = zhTwMaps[kind][normalizeTermKey(value)];
  return mapped || value;
}
