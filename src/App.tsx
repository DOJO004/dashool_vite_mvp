import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import CocktailDetailSheet from './components/CocktailDetailSheet';
import AboutSheet from './components/AboutSheet';
import DownloadAppSheet from './components/DownloadAppSheet';
import ArticleSheet from './components/ArticleSheet';
import ArticlesPage from './components/ArticlesPage';
import InventorySheet from './components/InventorySheet';
import LoginSheet from './components/LoginSheet';
import AppHeader from './components/AppHeader';
import SearchBar from './components/SearchBar';
import { useI18n } from './i18n';
import type { Cocktail } from './types/cocktail';
import type { Article } from './types/article';
import {
  getSupabaseSetupError,
  handleAuthRedirect,
  logout,
  restoreSession,
  sendMagicLink,
  signInWithGoogle,
  type AuthSession,
} from './services/auth';
import {
  deleteInventoryItem,
  fetchIngredientCatalog,
  fetchInventory,
  type IngredientCatalogItem,
  upsertInventoryItem,
} from './services/inventory';
import {
  buildRecommendation,
  normalizeIngredientName,
  type CocktailRecommendation,
} from './services/recommendation';
import { localizeCocktailName } from './cocktailTerms';

function statusRank(status: CocktailRecommendation['status']): number {
  if (status === 'can_make') return 0;
  if (status === 'almost') return 1;
  return 2;
}

function slugifyArticleFallback(value: string): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-_]/g, '');
}

function normalizePath(path: string): string {
  const trimmed = String(path || '').trim();
  if (!trimmed) return '/';
  const withoutQuery = trimmed.split(/[?#]/)[0] || '';
  const withLeadingSlash = withoutQuery.startsWith('/')
    ? withoutQuery
    : `/${withoutQuery}`;
  const collapsed = withLeadingSlash.replace(/\/{2,}/g, '/');
  return collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : collapsed;
}

function buildArticlePathFromValue(value: string): string | null {
  const trimmed = String(value || '').trim();
  if (!trimmed) return null;

  const withoutOrigin = trimmed.replace(/^https?:\/\/[^/]+/i, '');
  const normalized = normalizePath(withoutOrigin);
  const segments = normalized
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      try {
        return encodeURIComponent(decodeURIComponent(segment));
      } catch {
        return encodeURIComponent(segment);
      }
    });

  if (segments.length === 0) return null;
  return `/${segments.join('/')}`;
}

function getArticlePath(article: Article): string {
  const slugPath = buildArticlePathFromValue((article.slug || '').trim());
  if (slugPath) return slugPath;

  const fallbackSlug =
    article.id.replace(/-/g, '') || slugifyArticleFallback(article.title);
  return buildArticlePathFromValue(fallbackSlug) || '/articles';
}

function upsertHeadMeta(
  selector: string,
  attributeName: 'name' | 'property',
  attributeValue: string,
  content: string,
) {
  let meta = document.head.querySelector<HTMLMetaElement>(selector);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attributeName, attributeValue);
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', content);
}

const BASE_SPIRIT_ALIASES: Record<string, string[]> = {
  gin: ['gin'],
  whisky: ['whisky', 'whiskey', 'bourbon', 'scotch', 'rye'],
  vodka: ['vodka'],
  tequila: ['tequila', 'mezcal'],
  rum: ['rum', 'rhum', 'cachaca'],
  brandy: ['brandy', 'cognac', 'armagnac', 'calvados', 'pisco'],
};

function matchesBaseWineQuery(cocktail: Cocktail, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  const terms = BASE_SPIRIT_ALIASES[normalized] || [normalized];

  return cocktail.ingredients.some((ingredient) => {
    if ((ingredient.type || '').toLowerCase() !== 'base wine') return false;
    const name = (ingredient.name || '').toLowerCase();
    return terms.some((term) => name.includes(term));
  });
}

const QUICK_SEARCH_KEYWORDS = [
  { value: 'classics', labelKey: 'quickSearchClassics' },
  { value: 'gin', labelKey: 'quickSearchGin' },
  { value: 'whisky', labelKey: 'quickSearchWhisky' },
  { value: 'vodka', labelKey: 'quickSearchVodka' },
  { value: 'tequila', labelKey: 'quickSearchTequila' },
  { value: 'rum', labelKey: 'quickSearchRum' },
  { value: 'brandy', labelKey: 'quickSearchBrandy' },
] as const;

function App() {
  const { language, t } = useI18n();
  const [rows, setRows] = useState<Cocktail[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBooting, setIsBooting] = useState(true);
  const [isBootFading, setIsBootFading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [baseWineFilter, setBaseWineFilter] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCocktail, setSelectedCocktail] = useState<Cocktail | null>(
    null,
  );
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [showAgeGate, setShowAgeGate] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showDownloadApp, setShowDownloadApp] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [email, setEmail] = useState('');
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [showCraftableOnly, setShowCraftableOnly] = useState(false);
  const [craftableHint, setCraftableHint] = useState<string | null>(null);

  const [inventoryNames, setInventoryNames] = useState<string[]>([]);
  const [catalogIngredients, setCatalogIngredients] = useState<
    IngredientCatalogItem[]
  >([]);
  const [articles, setArticles] = useState<Article[]>([]);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setIsBootFading(true);
    }, 700);

    const hideTimer = window.setTimeout(() => {
      setIsBooting(false);
      setIsBootFading(false);
    }, 1000);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => {
    async function initializeAuth() {
      try {
        const redirectedSession = await handleAuthRedirect();
        if (redirectedSession) {
          setSession(redirectedSession);
          return;
        }

        const restoredSession = await restoreSession();
        setSession(restoredSession);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Auth initialization failed.';
        setAuthError(message);
      } finally {
        setAuthLoading(false);
      }
    }

    initializeAuth();
  }, []);

  useEffect(() => {
    async function loadNotionData() {
      try {
        const dataUrl = `${import.meta.env.BASE_URL}notion-cocktails.json`;
        const response = await fetch(dataUrl);
        if (!response.ok) {
          throw new Error(`Failed to load ${dataUrl} (${response.status})`);
        }

        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error(
            'notion-cocktails.json is missing or served as HTML. Check deploy build step includes: npm run notion:cocktails:export',
          );
        }

        const data = (await response.json()) as Cocktail[];
        setRows(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
      } finally {
        setLoading(false);
      }
    }

    loadNotionData();
  }, []);

  useEffect(() => {
    async function loadArticleData() {
      try {
        const dataUrl = `${import.meta.env.BASE_URL}notion-articles.json`;
        const response = await fetch(dataUrl);
        if (!response.ok) return;

        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) return;

        const data = (await response.json()) as Article[];
        if (Array.isArray(data)) {
          setArticles(data);
        }
      } catch {
        // Keep silent for optional article feed.
      }
    }

    loadArticleData();
  }, []);

  useEffect(() => {
    const normalizedCurrentPath = normalizePath(currentPath);
    if (normalizedCurrentPath === '/' || normalizedCurrentPath === '/articles') {
      setSelectedArticle(null);
      return;
    }
    if (articles.length === 0) return;

    const matched = articles.find((article) => {
      if (article.published === false) return false;
      return getArticlePath(article) === normalizedCurrentPath;
    });

    setSelectedArticle(matched || null);
  }, [articles, currentPath]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    if (inventoryNames.length > 0 && craftableHint) {
      setCraftableHint(null);
    }
  }, [craftableHint, inventoryNames.length]);

  useEffect(() => {
    const ageVerified = window.localStorage.getItem('dashool_age_verified');
    if (ageVerified !== 'true') {
      setShowAgeGate(true);
    }
  }, []);

  useEffect(() => {
    const shouldLockBody = Boolean(
      selectedCocktail ||
      selectedArticle ||
      showAgeGate ||
      showAbout ||
      showDownloadApp ||
      showInventory ||
      showAuthForm,
    );
    document.body.style.overflow = shouldLockBody ? 'hidden' : '';

    return () => {
      document.body.style.overflow = '';
    };
  }, [
    selectedCocktail,
    selectedArticle,
    showAgeGate,
    showAbout,
    showDownloadApp,
    showInventory,
    showAuthForm,
  ]);

  useEffect(() => {
    function handleWindowClick() {
      setShowMenu(false);
    }

    if (!showMenu) return;
    window.addEventListener('click', handleWindowClick);
    return () => {
      window.removeEventListener('click', handleWindowClick);
    };
  }, [showMenu]);

  useEffect(() => {
    const defaultTitle = 'dashool';
    const defaultDescription = 'Dashool cocktail guide and article library.';

    const title = selectedArticle?.meta_title?.trim() || selectedArticle?.title || defaultTitle;
    const description =
      selectedArticle?.meta_description?.trim() || defaultDescription;
    const shareImage = selectedArticle?.cover
      ? `${window.location.origin}${selectedArticle.cover}`
      : '';
    const canonicalUrl = `${window.location.origin}${currentPath}`;

    document.title = title;
    upsertHeadMeta('meta[name="description"]', 'name', 'description', description);
    upsertHeadMeta('meta[property="og:title"]', 'property', 'og:title', title);
    upsertHeadMeta(
      'meta[property="og:description"]',
      'property',
      'og:description',
      description,
    );
    upsertHeadMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertHeadMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    upsertHeadMeta(
      'meta[name="twitter:description"]',
      'name',
      'twitter:description',
      description,
    );

    upsertHeadMeta(
      'meta[property="og:image"]',
      'property',
      'og:image',
      shareImage,
    );
    upsertHeadMeta(
      'meta[name="twitter:image"]',
      'name',
      'twitter:image',
      shareImage,
    );
  }, [currentPath, selectedArticle]);

  useEffect(() => {
    if (!session) {
      setInventoryNames([]);
      return;
    }
    const currentSession = session;

    let isActive = true;

    async function loadUserData() {
      try {
        const [inventoryResult, catalogResult] = await Promise.allSettled([
          fetchInventory(currentSession),
          fetchIngredientCatalog(currentSession),
        ]);

        if (!isActive) return;

        if (inventoryResult.status === 'fulfilled') {
          setInventoryNames(inventoryResult.value);
        }

        if (
          catalogResult.status === 'fulfilled' &&
          catalogResult.value.length > 0
        ) {
          setCatalogIngredients(catalogResult.value);
        }

        if (inventoryResult.status === 'rejected') {
          setAuthError(
            inventoryResult.reason?.message || 'Failed to load inventory.',
          );
        }

        if (catalogResult.status === 'rejected') {
          setAuthError(
            catalogResult.reason?.message ||
              'Failed to load ingredient catalog.',
          );
        }
      } catch (err) {
        if (!isActive) return;
        const message =
          err instanceof Error ? err.message : 'Failed to load user data.';
        setAuthError(message);
      }
    }

    loadUserData();

    return () => {
      isActive = false;
    };
  }, [session]);

  async function handleSendMagicLink() {
    try {
      setAuthError(null);
      setMagicLinkSent(false);
      await sendMagicLink(email.trim());
      setMagicLinkSent(true);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to send magic link.';
      setAuthError(message);
    }
  }

  async function handleGoogleLogin() {
    try {
      setAuthError(null);
      await signInWithGoogle();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to sign in with Google.';
      setAuthError(message);
    }
  }

  async function handleLogout() {
    if (!session) return;
    await logout(session);
    setSession(null);
    setInventoryNames([]);
    setShowCraftableOnly(false);
    setShowMenu(false);
  }

  function handleFindCraftableClick() {
    if (!session) {
      setShowAuthForm(true);
      return;
    }
    if (inventoryNames.length === 0) {
      setShowInventory(true);
      setShowCraftableOnly(false);
      setCraftableHint(t('searchFillInventoryFirstHint'));
      return;
    }
    setCraftableHint(null);
    setShowCraftableOnly((prev) => !prev);
  }

  function handleToggleIngredient(ingredientName: string, nextChecked: boolean) {
    if (!session) return;

    setAuthError(null);

    const previousInventory = inventoryNames;
    const exists = previousInventory.includes(ingredientName);
    const nextInventory = nextChecked
      ? exists
        ? previousInventory
        : [...previousInventory, ingredientName].sort((a, b) =>
            a.localeCompare(b),
          )
      : previousInventory.filter((item) => item !== ingredientName);

    setInventoryNames(nextInventory);

    const request = nextChecked
      ? upsertInventoryItem(session, ingredientName)
      : deleteInventoryItem(session, ingredientName);

    void request.catch((err) => {
      setInventoryNames(previousInventory);
      const message =
        err instanceof Error ? err.message : 'Failed to update inventory.';
      setAuthError(message);
    });
  }

  function handleConfirmAdult() {
    window.localStorage.setItem('dashool_age_verified', 'true');
    setShowAgeGate(false);
  }

  function handleRejectAdult() {
    window.location.replace('about:blank');
  }

  const setupError = getSupabaseSetupError();

  const cocktails = useMemo(() => rows.filter((row) => row.published), [rows]);
  const normalizedNameQuery = debouncedQuery.trim().toLowerCase();

  const inventorySet = useMemo(() => new Set(inventoryNames), [inventoryNames]);
  const inventoryNormalized = useMemo(
    () => new Set(inventoryNames.map((name) => normalizeIngredientName(name))),
    [inventoryNames],
  );

  const cocktailCards = useMemo(() => {
    const filtered = cocktails.filter((row) => {
      const localizedName = localizeCocktailName(language, row.name, t);
      const matchesName = row.name
        .toLowerCase()
        .includes(normalizedNameQuery);
      const matchesLocalizedName = localizedName
        .toLowerCase()
        .includes(normalizedNameQuery);
      const matchesBaseWine = matchesBaseWineQuery(row, baseWineFilter);
      return (matchesName || matchesLocalizedName) && matchesBaseWine;
    });

    if (!session) {
      return filtered
        .map((row) => ({ row, recommendation: null }))
        .sort((a, b) => a.row.name.localeCompare(b.row.name));
    }

    const sorted = filtered
      .map((row) => {
        const recommendation = buildRecommendation(row, inventoryNormalized);
        return { row, recommendation };
      })
      .sort((a, b) => {
        const rankDiff =
          statusRank(a.recommendation.status) -
          statusRank(b.recommendation.status);
        if (rankDiff !== 0) return rankDiff;

        const missingDiff =
          a.recommendation.missingIngredients.length -
          b.recommendation.missingIngredients.length;
        if (missingDiff !== 0) return missingDiff;

        return a.row.name.localeCompare(b.row.name);
      });

    if (!showCraftableOnly) {
      return sorted;
    }

    return sorted.filter(
      ({ recommendation }) =>
        recommendation.status === 'can_make' ||
        recommendation.status === 'almost',
    );
  }, [
    cocktails,
    inventoryNormalized,
    normalizedNameQuery,
    baseWineFilter,
    language,
    session,
    showCraftableOnly,
    t,
  ]);

  const selectedRecommendation = useMemo(() => {
    if (!session) return null;
    if (!selectedCocktail) return null;
    return buildRecommendation(selectedCocktail, inventoryNormalized);
  }, [selectedCocktail, inventoryNormalized, session]);

  if (authLoading) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-[#121212] text-white'>
        <p className='text-sm text-white/70'>{t('authCheckingSession')}</p>
      </main>
    );
  }

  const normalizedCurrentPath = normalizePath(currentPath);
  const isArticleDetailPath =
    normalizedCurrentPath !== '/' && normalizedCurrentPath !== '/articles';
  const isArticlesRoute =
    normalizedCurrentPath === '/articles' || isArticleDetailPath;

  if (isArticlesRoute) {
    return (
      <main className='min-h-screen bg-[#121212] text-white'>
        <div className='mx-auto flex w-full max-w-md flex-col px-5 pb-28 pt-6'>
          <AppHeader
            session={session}
            showMenu={showMenu}
            setShowMenu={setShowMenu}
            onGoHome={() => {
              setShowMenu(false);
              navigate('/');
            }}
            onOpenArticles={() => {
              setShowMenu(false);
              navigate('/articles');
              setSelectedArticle(null);
            }}
            onOpenInventory={() => {
              setShowMenu(false);
              setShowInventory(true);
            }}
            onOpenAbout={() => {
              setShowMenu(false);
              setShowAbout(true);
            }}
            onOpenDownloadApp={() => {
              setShowMenu(false);
              setShowDownloadApp(true);
            }}
            onSignOut={handleLogout}
            onSignInWithGoogle={() => {
              setShowMenu(false);
              handleGoogleLogin();
            }}
          />

          <ArticlesPage
            articles={articles.filter((article) => article.published !== false)}
            onOpenArticle={(article) => {
              setSelectedArticle(article);
              navigate(getArticlePath(article));
            }}
          />
        </div>

        <ArticleSheet
          open={Boolean(selectedArticle)}
          onClose={() => {
            setSelectedArticle(null);
            navigate('/articles');
          }}
          article={selectedArticle}
        />
        <InventorySheet
          open={showInventory}
          onClose={() => setShowInventory(false)}
          ingredients={catalogIngredients}
          inventory={inventorySet}
          onToggleIngredient={handleToggleIngredient}
        />
        <AboutSheet open={showAbout} onClose={() => setShowAbout(false)} />
        <DownloadAppSheet
          open={showDownloadApp}
          onClose={() => setShowDownloadApp(false)}
        />
        <LoginSheet
          open={showAuthForm}
          onClose={() => setShowAuthForm(false)}
          email={email}
          onEmailChange={setEmail}
          onSendMagicLink={handleSendMagicLink}
          onContinueWithGoogle={handleGoogleLogin}
          canSendMagicLink={Boolean(email.trim()) && !setupError}
          setupError={setupError}
          magicLinkSent={magicLinkSent}
        />
      </main>
    );
  }

  return (
    <main className='min-h-screen bg-[#121212] text-white'>
      {isBooting && (
        <div
          className={`fixed inset-0 z-[110] flex flex-col items-center justify-center bg-[#121212] transition-opacity duration-300 ${
            isBootFading ? 'opacity-0' : 'opacity-100'
          }`}>
          <h1 className='logo-brand'>
            <span className='text-[#f4af25]'>D</span>
            <span className='text-white'>ashool</span>
          </h1>
          <p className='mt-4 text-sm text-white/70'>{t('appBootLoading')}</p>
        </div>
      )}

      <div className='mx-auto flex w-full max-w-md flex-col px-5 pb-28 pt-6'>
        <AppHeader
          session={session}
          showMenu={showMenu}
          setShowMenu={setShowMenu}
          onGoHome={() => {
            setShowMenu(false);
            navigate('/');
          }}
          onOpenArticles={() => {
            setShowMenu(false);
            navigate('/articles');
            setSelectedArticle(null);
          }}
          onOpenInventory={() => {
            setShowMenu(false);
            setShowInventory(true);
          }}
          onOpenAbout={() => {
            setShowMenu(false);
            setShowAbout(true);
          }}
          onOpenDownloadApp={() => {
            setShowMenu(false);
            setShowDownloadApp(true);
          }}
          onSignOut={handleLogout}
          onSignInWithGoogle={() => {
            setShowMenu(false);
            handleGoogleLogin();
          }}
        />

        <SearchBar
          query={query}
          onQueryChange={setQuery}
          loading={loading}
          onClear={() => setQuery('')}
        />

        <button
          type='button'
          onClick={handleFindCraftableClick}
          className={`mb-5 w-full rounded-full px-5 py-3 text-center text-xs font-bold uppercase tracking-[0.08em] transition ${
            showCraftableOnly
              ? 'bg-gradient-to-r from-[#f6d66b] via-[#e5b52b] to-[#bf8f15] text-[#1a1406] shadow-[0_0_0_2px_rgba(234,183,45,0.28)]'
              : 'bg-gradient-to-r from-[#f2c645] via-[#e6b52a] to-[#cc9518] text-[#1a1406] hover:brightness-95'
          }`}>
          {t('searchFindCraftable')}
        </button>
        {craftableHint && (
          <p className='-mt-3 mb-5 text-center text-xs text-white/55'>
            {craftableHint}
          </p>
        )}
        {showCraftableOnly && (
          <p className='-mt-3 mb-5 text-center text-xs text-white/45'>
            {t('searchCraftableAlmostHint')}
          </p>
        )}

        <div className='mb-4 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
          <div className='flex min-w-max gap-2 pr-2'>
            {QUICK_SEARCH_KEYWORDS.map(({ value, labelKey }) => {
              const isClassics = value === 'classics';
              const targetFilter = isClassics ? '' : value;
              const isActive =
                (isClassics && baseWineFilter === '') ||
                baseWineFilter === value;

              return (
                <button
                  key={value}
                  type='button'
                  onClick={() => setBaseWineFilter(targetFilter)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.04em] transition ${
                    isActive
                      ? 'border-[#f4af25] bg-[#f4af25]/15 text-[#f4af25]'
                      : 'border-white/20 text-white/75 hover:border-white/35 hover:text-white'
                  }`}>
                  {t(labelKey)}
                </button>
              );
            })}
          </div>
        </div>

        {authError && (
          <p className='mb-4 text-sm text-red-300'>
            {t('authErrorPrefix')}: {authError}
          </p>
        )}
        {error && (
          <p className='text-red-300'>
            {t('errorPrefix')}: {error}
          </p>
        )}
        {!loading && !error && cocktailCards.length === 0 && (
          <p className='text-white/70'>{t('noDataFound')}</p>
        )}

        <section className='grid grid-cols-2 gap-2.5'>
          {loading &&
            [0, 1, 2, 3].map((item) => (
              <article key={`skeleton-${item}`} className='animate-pulse'>
                <div className='aspect-[3/4] w-full rounded-[22px] bg-white/10' />
                <div className='mt-2 h-5 w-2/3 rounded-lg bg-white/10' />
                <p className='mt-2 text-xs text-white/40'>
                  {t('loadingCocktail')}
                </p>
              </article>
            ))}

          {!loading &&
            !error &&
            cocktailCards.map(({ row }, index) => {
              const englishName = row.name;
              const localizedName = localizeCocktailName(language, row.name, t);
              const showLocalizedName =
                localizedName.trim().toLowerCase() !==
                englishName.trim().toLowerCase();
              return (
                <article
                  key={`${row.name || 'cocktail'}-${index}`}
                  className='group'>
                <button
                  type='button'
                  onClick={() => setSelectedCocktail(row)}
                  className='block w-full text-left'>
                  <div className='relative aspect-[3/4] overflow-hidden rounded-[22px] bg-[#121212]'>
                    {row.image_url ? (
                      <img
                        src={row.image_url}
                        alt={localizedName}
                        className='h-full w-full object-cover object-[50%_32%]'
                        loading='lazy'
                      />
                    ) : (
                      <div className='h-full w-full bg-gradient-to-b from-[#1b1f27] to-[#0d1017]' />
                    )}
                    <div
                      className='absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[rgba(0,0,0,0.8)] to-transparent'
                    />

                    <div className='absolute bottom-2.5 left-2.5 right-2.5'>
                      <h2 className='card-title line-clamp-2 text-white'>
                        {englishName}
                      </h2>
                      {showLocalizedName && (
                        <p className='mt-1 line-clamp-1 text-[11px] text-white/70'>
                          {localizedName}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
                </article>
              );
            })}
        </section>
      </div>

      <CocktailDetailSheet
        cocktail={selectedCocktail}
        recommendation={selectedRecommendation}
        open={Boolean(selectedCocktail)}
        onClose={() => setSelectedCocktail(null)}
        onRequestLogin={() => setShowAuthForm(true)}
        onManageInventory={() => {
          if (session) {
            setShowInventory(true);
            return;
          }
          setShowAuthForm(true);
        }}
      />

      <InventorySheet
        open={showInventory}
        onClose={() => setShowInventory(false)}
        ingredients={catalogIngredients}
        inventory={inventorySet}
        onToggleIngredient={handleToggleIngredient}
      />

      <AboutSheet open={showAbout} onClose={() => setShowAbout(false)} />
      <DownloadAppSheet
        open={showDownloadApp}
        onClose={() => setShowDownloadApp(false)}
      />

      <LoginSheet
        open={showAuthForm}
        onClose={() => setShowAuthForm(false)}
        email={email}
        onEmailChange={setEmail}
        onSendMagicLink={handleSendMagicLink}
        onContinueWithGoogle={handleGoogleLogin}
        canSendMagicLink={Boolean(email.trim()) && !setupError}
        setupError={setupError}
        magicLinkSent={magicLinkSent}
      />

      {showAgeGate && (
        <div className='fixed inset-0 z-[100] flex items-center justify-center bg-black/85 px-6'>
          <div className='w-full max-w-sm rounded-2xl border border-white/20 bg-[#121212] p-6 text-center'>
            <h2 className='text-2xl font-semibold'>{t('ageGateTitle')}</h2>
            <p className='mt-3 text-white/80'>{t('ageGateQuestion')}</p>
            <div className='mt-6 grid grid-cols-2 gap-3'>
              <button
                type='button'
                onClick={handleConfirmAdult}
                className='rounded-xl bg-[#f4af25] px-4 py-3 font-semibold text-[#18120b]'>
                {t('ageGateYes')}
              </button>
              <button
                type='button'
                onClick={handleRejectAdult}
                className='rounded-xl border border-white/20 px-4 py-3 font-semibold text-white'>
                {t('ageGateNo')}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
