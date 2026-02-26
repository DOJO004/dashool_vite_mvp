import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { dictionaries } from './i18n-dictionaries';
import type { DictionaryKey, Language, VolumeUnit } from './i18n-types';

export type { Dictionary, DictionaryKey, Language, VolumeUnit } from './i18n-types';

type I18nContextValue = {
  language: Language;
  setLanguage: (next: Language) => void;
  volumeUnit: VolumeUnit;
  setVolumeUnit: (next: VolumeUnit) => void;
  t: (key: DictionaryKey) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

const LANGUAGE_STORAGE_KEY = 'dashool_lang';
const VOLUME_UNIT_STORAGE_KEY = 'dashool_volume_unit';

function detectInitialLanguage(): Language {
  const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (saved === 'en' || saved === 'zh-TW') return saved;

  const browserLang = window.navigator.language.toLowerCase();
  return browserLang.startsWith('zh') ? 'zh-TW' : 'en';
}

function detectInitialVolumeUnit(): VolumeUnit {
  const saved = window.localStorage.getItem(VOLUME_UNIT_STORAGE_KEY);
  if (saved === 'ml' || saved === 'oz') return saved;
  return 'ml';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() =>
    detectInitialLanguage(),
  );
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>(() =>
    detectInitialVolumeUnit(),
  );

  useEffect(() => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    document.documentElement.lang = language === 'zh-TW' ? 'zh-Hant' : 'en';
  }, [language]);

  useEffect(() => {
    window.localStorage.setItem(VOLUME_UNIT_STORAGE_KEY, volumeUnit);
  }, [volumeUnit]);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage,
      volumeUnit,
      setVolumeUnit,
      t: (key) => dictionaries[language][key],
    }),
    [language, volumeUnit],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return context;
}
