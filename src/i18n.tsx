import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type Language = 'zh-TW' | 'en';
export type VolumeUnit = 'ml' | 'oz';

type Dictionary = {
  appBootLoading: string;
  menuOpenAria: string;
  menuMyInventory: string;
  menuArticles: string;
  menuSignOut: string;
  menuAbout: string;
  menuDownloadApp: string;
  menuBetaBadge: string;
  menuLanguageTitle: string;
  menuLanguageZh: string;
  menuLanguageEn: string;
  menuVolumeTitle: string;
  menuVolumeMl: string;
  menuVolumeOz: string;
  searchClearAria: string;
  searchPlaceholder: string;
  searchFindCraftable: string;
  searchCraftableAlmostHint: string;
  searchFillInventoryFirstHint: string;
  sectionExploreClassics: string;
  errorPrefix: string;
  noDataFound: string;
  loadingCocktail: string;
  ageGateTitle: string;
  ageGateQuestion: string;
  ageGateYes: string;
  ageGateNo: string;

  aboutTitle: string;
  aboutIntro: string;
  aboutDisclaimer: string;
  aboutContactLabel: string;
  aboutContactHint: string;
  articlesTitle: string;
  articlesEmpty: string;
  articlesBackHome: string;
  articlesShare: string;
  articlesShareCopied: string;
  articlesShareFailed: string;

  downloadTitle: string;
  downloadHeadline: string;
  downloadIntroLine1: string;
  downloadIntroLine2: string;
  downloadIntroLine3: string;
  downloadInstallLine1: string;
  downloadInstallLine2: string;
  downloadNoStore: string;
  downloadWhyTitle: string;
  downloadWhy1: string;
  downloadWhy2: string;
  downloadWhy3: string;
  downloadWhy4: string;
  downloadWhyClosing1: string;
  downloadWhyClosing2: string;
  downloadIOS: string;
  downloadIOSHint: string;
  downloadIOSStep1: string;
  downloadIOSStep2: string;
  downloadIOSStep3: string;
  downloadIOSDone: string;
  downloadAndroid: string;
  downloadAndroidHint: string;
  downloadAndroidTip: string;
  downloadOr: string;
  downloadAndroidStep1: string;
  downloadAndroidStep2: string;
  downloadAndroidStep3: string;
  downloadAndroidDone: string;
  downloadDesktop: string;
  downloadDesktopHint: string;
  downloadDesktopTip: string;
  downloadDesktopLine1: string;
  downloadDesktopLine2: string;
  downloadDesktopEnd1: string;
  downloadDesktopEnd2: string;
  downloadReminder: string;
  downloadReminderHint: string;
  downloadReminder1: string;
  downloadReminder2: string;
  downloadReminder3: string;

  detailPrepTime: string;
  detailStrength: string;
  detailMethod: string;
  detailGlass: string;
  detailIngredients: string;
  detailNoIngredients: string;
  detailProTip: string;
  detailInstructions: string;
  detailAmountGarnish: string;
  detailAmountEmpty: string;
  detailValueNA: string;
  detailStatusNoRecommendation: string;
  detailStatusCanMakeNow: string;
  detailStatusAlmostReady: string;
  detailStatusMissingCount: string;
  detailInventoryStatus: string;
  detailInventoryManageAria: string;
  detailInventoryHave: string;
  detailInventoryNeed: string;
  detailInventoryNoMatchingItems: string;
  detailInventoryNoMissingItems: string;

  inventorySearchPlaceholder: string;
  inventoryClearSearchAria: string;
  inventoryOwnedLabel: string;
  inventoryTypeBaseSpirit: string;
  inventoryTypeLiqueur: string;
  inventoryTypeFortifiedWine: string;
  inventoryTypeJuice: string;
  inventoryTypeSyrup: string;
  inventoryTypeSweetener: string;
  inventoryTypeBitters: string;
  inventoryTypeDairy: string;
  inventoryTypeSoda: string;
  inventoryTypeFruit: string;
  inventoryTypeGarnish: string;
  inventoryTypeOther: string;
  inventorySaving: string;
  inventoryNoIngredientFound: string;
  inventoryBetaNotice: string;

  authSignInForInventory: string;
  authEmailPlaceholder: string;
  authSendMagicLink: string;
  authContinueWithGoogle: string;
  authMagicLinkSent: string;
  authSignedInAs: string;
  authGuestMode: string;
  authGuestModeTitle: string;
  authMenuSignInWithGoogle: string;
  authCheckingSession: string;
  authErrorPrefix: string;
};

const dictionaries: Record<Language, Dictionary> = {
  'zh-TW': {
    appBootLoading: '載入中...',
    menuOpenAria: '開啟選單',
    menuMyInventory: '我的庫存',
    menuArticles: '文章',
    menuSignOut: '登出',
    menuAbout: '關於',
    menuDownloadApp: '下載 App',
    menuBetaBadge: 'BETA',
    menuLanguageTitle: '語言',
    menuLanguageZh: '中文',
    menuLanguageEn: 'English',
    menuVolumeTitle: '容量單位',
    menuVolumeMl: 'ml',
    menuVolumeOz: 'oz',
    searchClearAria: '清除搜尋',
    searchPlaceholder: '搜尋調酒...',
    searchFindCraftable: '找出可製作的調酒',
    searchCraftableAlmostHint: '可製作 / 差 1 種材料內的調酒',
    searchFillInventoryFirstHint:
      '請先新增你的庫存材料，才能查看可製作與接近可製作的調酒。',
    sectionExploreClassics: '經典調酒',
    errorPrefix: '錯誤',
    noDataFound: '找不到資料。',
    loadingCocktail: '載入調酒中...',
    ageGateTitle: '年齡確認',
    ageGateQuestion: '請問你是否已滿 18 歲？',
    ageGateYes: '是',
    ageGateNo: '否',

    aboutTitle: '關於',
    aboutIntro: 'Dashool 提供經典調酒的材料與步驟，讓你在手機上也能快速找到想要的配方。',
    aboutDisclaimer: '資料整理自公開網路來源，內容僅供參考，請依實際情況調整。',
    aboutContactLabel: '聯絡方式',
    aboutContactHint: '若有問題、建議或想合作，歡迎來信。',
    articlesTitle: '文章',
    articlesEmpty: '目前沒有文章。',
    articlesBackHome: '回首頁',
    articlesShare: '分享',
    articlesShareCopied: '連結已複製',
    articlesShareFailed: '分享失敗，請稍後再試',

    downloadTitle: '下載 App',
    downloadHeadline: '將網站安裝為 App',
    downloadIntroLine1: '這個調酒資料庫支援',
    downloadIntroLine2: 'PWA（Progressive Web App）',
    downloadIntroLine3: '。',
    downloadInstallLine1: '你可以將它安裝到手機或電腦，',
    downloadInstallLine2: '像原生 App 一樣使用。',
    downloadNoStore: '無需 App Store。',
    downloadWhyTitle: '為什麼要安裝？',
    downloadWhy1: '更快的開啟速度',
    downloadWhy2: '全螢幕體驗',
    downloadWhy3: '可直接從桌面打開',
    downloadWhy4: '未來將支援收藏與個人推薦功能',
    downloadWhyClosing1: '這個網站本來就是設計成「工具」，',
    downloadWhyClosing2: '安裝後體驗會更完整。',
    downloadIOS: 'iPhone（iOS）',
    downloadIOSHint: '請使用 Safari 開啟網站。 (Chrome 也可以)',
    downloadIOSStep1: '點擊下方「分享」按鈕',
    downloadIOSStep2: '選擇「加入主畫面」',
    downloadIOSStep3: '點擊新增',
    downloadIOSDone: '完成後，圖示會出現在你的主畫面。',
    downloadAndroid: 'Android',
    downloadAndroidHint: '請使用 Chrome 開啟網站。',
    downloadAndroidTip: '若支援安裝，網址列會顯示「安裝 App」提示。',
    downloadOr: '或：',
    downloadAndroidStep1: '點擊右上角 ⋮',
    downloadAndroidStep2: '選擇「安裝應用程式」',
    downloadAndroidStep3: '確認安裝',
    downloadAndroidDone: '安裝後會出現在 App 清單中。',
    downloadDesktop: '電腦（Mac / Windows）',
    downloadDesktopHint: '請使用 Chrome 開啟網站。',
    downloadDesktopTip: '網址列右側會出現安裝圖示。',
    downloadDesktopLine1: '點擊 → 安裝',
    downloadDesktopLine2: '即可將網站變成獨立桌面應用程式。',
    downloadDesktopEnd1: '沒有分頁、沒有網址列，',
    downloadDesktopEnd2: '就像真正的桌面 App。',
    downloadReminder: '小提醒',
    downloadReminderHint: '若沒有看到安裝提示：',
    downloadReminder1: '請確認使用 Chrome 或 Safari',
    downloadReminder2: '重新整理頁面',
    downloadReminder3: '確認瀏覽器為最新版本',

    detailPrepTime: '準備時間',
    detailStrength: '酒感',
    detailMethod: '手法',
    detailGlass: '杯型',
    detailIngredients: '材料',
    detailNoIngredients: '沒有材料資料。',
    detailProTip: '專業提示',
    detailInstructions: '步驟',
    detailAmountGarnish: '裝飾',
    detailAmountEmpty: '-',
    detailValueNA: '無',
    detailStatusNoRecommendation: '尚無推薦結果',
    detailStatusCanMakeNow: '現在可調製',
    detailStatusAlmostReady: '快完成了（缺少 {count} 項）',
    detailStatusMissingCount: '缺少 {count} 項',
    detailInventoryStatus: '庫存狀態',
    detailInventoryManageAria: '管理庫存',
    detailInventoryHave: '已擁有',
    detailInventoryNeed: '尚需',
    detailInventoryNoMatchingItems: '沒有符合的項目',
    detailInventoryNoMissingItems: '不缺任何材料',

    inventorySearchPlaceholder: '搜尋原料...',
    inventoryClearSearchAria: '清除原料搜尋',
    inventoryOwnedLabel: '已擁有',
    inventoryTypeBaseSpirit: '基酒',
    inventoryTypeLiqueur: '利口酒',
    inventoryTypeFortifiedWine: '加烈葡萄酒',
    inventoryTypeJuice: '果汁',
    inventoryTypeSyrup: '糖漿',
    inventoryTypeSweetener: '甜味劑',
    inventoryTypeBitters: '苦精',
    inventoryTypeDairy: '乳製品',
    inventoryTypeSoda: '汽水',
    inventoryTypeFruit: '水果',
    inventoryTypeGarnish: '裝飾',
    inventoryTypeOther: '其他',
    inventorySaving: '儲存中...',
    inventoryNoIngredientFound: '找不到原料。',
    inventoryBetaNotice:
      'Beta 測試中：庫存功能開放完整體驗，資料與權限可能調整。',

    authSignInForInventory: '登入以管理庫存',
    authEmailPlaceholder: 'you@example.com',
    authSendMagicLink: '寄送登入連結到 Email',
    authContinueWithGoogle: '使用 Google 繼續',
    authMagicLinkSent: '登入連結已寄出，請到信箱收信。',
    authSignedInAs: '已登入：{user}',
    authGuestMode: '訪客模式：你可以瀏覽酒譜，登入後可管理個人庫存。',
    authGuestModeTitle: '訪客模式',
    authMenuSignInWithGoogle: '使用 Google 登入',
    authCheckingSession: '檢查登入狀態中...',
    authErrorPrefix: '登入錯誤',
  },
  en: {
    appBootLoading: 'Loading...',
    menuOpenAria: 'Open menu',
    menuMyInventory: 'My Inventory',
    menuArticles: 'Articles',
    menuSignOut: 'Sign out',
    menuAbout: 'About',
    menuDownloadApp: 'Download App',
    menuBetaBadge: 'BETA',
    menuLanguageTitle: 'Language',
    menuLanguageZh: '中文',
    menuLanguageEn: 'English',
    menuVolumeTitle: 'Volume Unit',
    menuVolumeMl: 'ml',
    menuVolumeOz: 'oz',
    searchClearAria: 'Clear search',
    searchPlaceholder: 'Search cocktails...',
    searchFindCraftable: 'Find craftable cocktails',
    searchCraftableAlmostHint:
      'Cocktails you can make after preparing 1 more ingredient',
    searchFillInventoryFirstHint:
      'Please add ingredients to your inventory first to see craftable and almost-craftable cocktails.',
    sectionExploreClassics: 'Explore Classics',
    errorPrefix: 'Error',
    noDataFound: 'No data found.',
    loadingCocktail: 'Loading cocktail...',
    ageGateTitle: 'Age Verification',
    ageGateQuestion: 'Are you 18 years old or above?',
    ageGateYes: 'Yes',
    ageGateNo: 'No',

    aboutTitle: 'About',
    aboutIntro:
      'Dashool provides ingredients and steps for classic cocktails, so you can quickly find recipes on your phone.',
    aboutDisclaimer:
      'Data is compiled from public online sources and is for reference only. Please adjust based on your situation.',
    aboutContactLabel: 'Contact',
    aboutContactHint: 'For questions, suggestions, or collaborations, feel free to email us.',
    articlesTitle: 'Articles',
    articlesEmpty: 'No articles yet.',
    articlesBackHome: 'Back Home',
    articlesShare: 'Share',
    articlesShareCopied: 'Link copied',
    articlesShareFailed: 'Share failed. Please try again.',

    downloadTitle: 'Download App',
    downloadHeadline: 'Install this website as an app',
    downloadIntroLine1: 'This cocktail library supports',
    downloadIntroLine2: 'PWA (Progressive Web App)',
    downloadIntroLine3: '.',
    downloadInstallLine1: 'You can install it on your phone or desktop,',
    downloadInstallLine2: 'and use it like a native app.',
    downloadNoStore: 'No App Store required.',
    downloadWhyTitle: 'Why install it?',
    downloadWhy1: 'Faster launch speed',
    downloadWhy2: 'Full-screen experience',
    downloadWhy3: 'Open directly from your home screen',
    downloadWhy4: 'Favorites and personal recommendations coming soon',
    downloadWhyClosing1: 'This site is designed as a utility tool,',
    downloadWhyClosing2: 'and the installed experience is more complete.',
    downloadIOS: 'iPhone (iOS)',
    downloadIOSHint: 'Open the site in Safari. (Chrome also works)',
    downloadIOSStep1: 'Tap the Share button',
    downloadIOSStep2: 'Select Add to Home Screen',
    downloadIOSStep3: 'Tap Add',
    downloadIOSDone: 'The icon will appear on your home screen when finished.',
    downloadAndroid: 'Android',
    downloadAndroidHint: 'Open the site in Chrome.',
    downloadAndroidTip: 'If install is supported, an Install App prompt appears in the address bar.',
    downloadOr: 'Or:',
    downloadAndroidStep1: 'Tap the top-right menu ⋮',
    downloadAndroidStep2: 'Select Install app',
    downloadAndroidStep3: 'Confirm install',
    downloadAndroidDone: 'It will appear in your app list after installation.',
    downloadDesktop: 'Desktop (Mac / Windows)',
    downloadDesktopHint: 'Open the site in Chrome.',
    downloadDesktopTip: 'An install icon appears on the right side of the address bar.',
    downloadDesktopLine1: 'Click Install',
    downloadDesktopLine2: 'to turn the site into a standalone desktop app.',
    downloadDesktopEnd1: 'No tabs, no address bar,',
    downloadDesktopEnd2: 'just like a real desktop app.',
    downloadReminder: 'Tips',
    downloadReminderHint: 'If you do not see an install prompt:',
    downloadReminder1: 'Make sure you are using Chrome or Safari',
    downloadReminder2: 'Refresh the page',
    downloadReminder3: 'Update your browser to the latest version',

    detailPrepTime: 'Prep Time',
    detailStrength: 'Strength',
    detailMethod: 'Method',
    detailGlass: 'Glass',
    detailIngredients: 'Ingredients',
    detailNoIngredients: 'No ingredients data.',
    detailProTip: 'Pro Tip',
    detailInstructions: 'Instructions',
    detailAmountGarnish: 'Garnish',
    detailAmountEmpty: '-',
    detailValueNA: 'N/A',
    detailStatusNoRecommendation: 'No recommendation',
    detailStatusCanMakeNow: 'Can make now',
    detailStatusAlmostReady: 'Almost ready (missing {count})',
    detailStatusMissingCount: 'Missing {count}',
    detailInventoryStatus: 'Inventory Status',
    detailInventoryManageAria: 'Manage inventory',
    detailInventoryHave: 'Have',
    detailInventoryNeed: 'Need',
    detailInventoryNoMatchingItems: 'No matching items',
    detailInventoryNoMissingItems: 'No missing items',

    inventorySearchPlaceholder: 'Search ingredient...',
    inventoryClearSearchAria: 'Clear ingredient search',
    inventoryOwnedLabel: 'Owned',
    inventoryTypeBaseSpirit: 'Base Spirit',
    inventoryTypeLiqueur: 'Liqueur',
    inventoryTypeFortifiedWine: 'Fortified Wine',
    inventoryTypeJuice: 'Juice',
    inventoryTypeSyrup: 'Syrup',
    inventoryTypeSweetener: 'Sweetener',
    inventoryTypeBitters: 'Bitters',
    inventoryTypeDairy: 'Dairy',
    inventoryTypeSoda: 'Soda',
    inventoryTypeFruit: 'Fruit',
    inventoryTypeGarnish: 'Garnish',
    inventoryTypeOther: 'Other',
    inventorySaving: 'Saving...',
    inventoryNoIngredientFound: 'No ingredient found.',
    inventoryBetaNotice:
      'Beta testing: inventory features are fully open for testing, and data or permissions may change.',

    authSignInForInventory: 'Sign In For Inventory',
    authEmailPlaceholder: 'you@example.com',
    authSendMagicLink: 'Send sign-in link to email',
    authContinueWithGoogle: 'Continue with Google',
    authMagicLinkSent: 'Sign-in link sent. Please check your inbox.',
    authSignedInAs: 'Signed in as {user}',
    authGuestMode:
      'Guest mode: you can browse recipes. Sign in to manage inventory.',
    authGuestModeTitle: 'Guest mode',
    authMenuSignInWithGoogle: 'Sign in with Google',
    authCheckingSession: 'Checking session...',
    authErrorPrefix: 'Auth error',
  },
};

type I18nContextValue = {
  language: Language;
  setLanguage: (next: Language) => void;
  volumeUnit: VolumeUnit;
  setVolumeUnit: (next: VolumeUnit) => void;
  t: (key: keyof Dictionary) => string;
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
  const [language, setLanguage] = useState<Language>(() => detectInitialLanguage());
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
