import { useEffect, useMemo, useState } from 'react';
import CocktailDetailSheet from './components/CocktailDetailSheet';
import AboutSheet from './components/AboutSheet';
import DownloadAppSheet from './components/DownloadAppSheet';
import InventorySheet from './components/InventorySheet';
import type { Cocktail } from './types/cocktail';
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
  upsertInventoryItem,
} from './services/inventory';
import {
  buildRecommendation,
  normalizeIngredientName,
  type CocktailRecommendation,
} from './services/recommendation';

function collectIngredientCatalog(rows: Cocktail[]): string[] {
  const set = new Set<string>();
  rows.forEach((cocktail) => {
    cocktail.ingredients.forEach((ingredient) => {
      const name = ingredient.name?.trim();
      if (name) set.add(name);
    });
  });

  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

function statusRank(status: CocktailRecommendation['status']): number {
  if (status === 'can_make') return 0;
  if (status === 'almost') return 1;
  return 2;
}

function renderBadgeText(recommendation: CocktailRecommendation): string {
  if (recommendation.status === 'can_make') return 'Can make';
  if (recommendation.status === 'almost') {
    return `Almost (${recommendation.missingIngredients.length} missing)`;
  }
  return `Missing ${recommendation.missingIngredients.length}`;
}

function renderStatusClass(recommendation: CocktailRecommendation): string {
  if (recommendation.status === 'can_make') {
    return 'bg-green-500/20 text-green-300 border-green-400/35';
  }
  if (recommendation.status === 'almost') {
    return 'bg-[#f4af25]/20 text-[#f7c96a] border-[#f4af25]/35';
  }
  return 'bg-white/10 text-white/65 border-white/20';
}

function App() {
  const { language, setLanguage, t } = useI18n();
  const [rows, setRows] = useState<Cocktail[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBooting, setIsBooting] = useState(true);
  const [isBootFading, setIsBootFading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCocktail, setSelectedCocktail] = useState<Cocktail | null>(
    null,
  );
  const [showAgeGate, setShowAgeGate] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showDownloadApp, setShowDownloadApp] = useState(false);
  const [showInventory, setShowInventory] = useState(false);

  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [email, setEmail] = useState('');
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  const [inventoryNames, setInventoryNames] = useState<string[]>([]);
  const [catalogNames, setCatalogNames] = useState<string[]>([]);
  const [savingIngredientName, setSavingIngredientName] = useState<
    string | null
  >(null);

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
        const dataUrl = `${import.meta.env.BASE_URL}notion-data.json`;
        const response = await fetch(dataUrl);
        if (!response.ok) {
          throw new Error(`Failed to load ${dataUrl} (${response.status})`);
        }

        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error(
            'notion-data.json is missing or served as HTML. Check deploy build step includes: npm run notion:export',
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
    if (catalogNames.length > 0) return;
    if (rows.length === 0) return;
    setCatalogNames(collectIngredientCatalog(rows));
  }, [catalogNames.length, rows]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const ageVerified = window.localStorage.getItem('dashool_age_verified');
    if (ageVerified !== 'true') {
      setShowAgeGate(true);
    }
  }, []);

  useEffect(() => {
    const shouldLockBody = Boolean(
      selectedCocktail ||
      showAgeGate ||
      showAbout ||
      showDownloadApp ||
      showInventory,
    );
    document.body.style.overflow = shouldLockBody ? 'hidden' : '';

    return () => {
      document.body.style.overflow = '';
    };
  }, [
    selectedCocktail,
    showAgeGate,
    showAbout,
    showDownloadApp,
    showInventory,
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
          setCatalogNames(catalogResult.value);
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
    setShowMenu(false);
  }

  async function handleToggleIngredient(
    ingredientName: string,
    nextChecked: boolean,
  ) {
    if (!session) return;

    setSavingIngredientName(ingredientName);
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

    try {
      if (nextChecked) {
        await upsertInventoryItem(session, ingredientName);
      } else {
        await deleteInventoryItem(session, ingredientName);
      }
    } catch (err) {
      setInventoryNames(previousInventory);
      const message =
        err instanceof Error ? err.message : 'Failed to update inventory.';
      setAuthError(message);
    } finally {
      setSavingIngredientName(null);
    }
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
  const normalizedQuery = debouncedQuery.trim().toLowerCase();

  const inventorySet = useMemo(() => new Set(inventoryNames), [inventoryNames]);
  const inventoryNormalized = useMemo(
    () => new Set(inventoryNames.map((name) => normalizeIngredientName(name))),
    [inventoryNames],
  );

  const cocktailCards = useMemo(() => {
    const filtered = cocktails.filter((row) =>
      row.name.toLowerCase().includes(normalizedQuery),
    );

    if (!session) {
      return filtered
        .map((row) => ({ row, recommendation: null }))
        .sort((a, b) => a.row.name.localeCompare(b.row.name));
    }

    return filtered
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
  }, [cocktails, inventoryNormalized, normalizedQuery, session]);

  const selectedRecommendation = useMemo(() => {
    if (!session) return null;
    if (!selectedCocktail) return null;
    return buildRecommendation(selectedCocktail, inventoryNormalized);
  }, [selectedCocktail, inventoryNormalized, session]);

  if (authLoading) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-[#121212] text-white'>
        <p className='text-sm text-white/70'>Checking session...</p>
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
          <h1 className='text-5xl font-semibold tracking-tight'>
            <span className='text-[#f4af25]'>D</span>
            <span className='text-white'>ashool</span>
          </h1>
          <p className='mt-4 text-sm text-white/70'>{t('appBootLoading')}</p>
        </div>
      )}

      <div className='mx-auto flex w-full max-w-md flex-col px-5 pb-28 pt-6'>
        <header className='mb-6 flex items-center justify-between'>
          <h1 className='text-3xl font-semibold tracking-tight'>
            <span className='text-[#f4af25]'>D</span>
            <span className='text-white'>ashool</span>
          </h1>
          <div className='relative'>
            <button
              type='button'
              aria-label={t('menuOpenAria')}
              onClick={(event) => {
                event.stopPropagation();
                setShowMenu((prev) => !prev);
              }}
              className='flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/80'>
              <svg
                viewBox='0 0 24 24'
                fill='none'
                xmlns='http://www.w3.org/2000/svg'
                className='h-5 w-5'>
                <path
                  d='M4 7H20M4 12H20M4 17H20'
                  stroke='currentColor'
                  strokeWidth='1.8'
                  strokeLinecap='round'
                />
              </svg>
            </button>

            {showMenu && (
              <div
                className='absolute right-0 top-12 min-w-40 rounded-xl border border-white/15 bg-[#1a1a1a] py-1 shadow-lg'
                onClick={(event) => event.stopPropagation()}>
                {session && (
                  <button
                    type='button'
                    onClick={() => {
                      setShowMenu(false);
                      setShowInventory(true);
                    }}
                    className='block w-full px-4 py-2 text-left text-sm text-white/90 hover:bg-white/10'>
                    My Inventory
                  </button>
                )}
                <button
                  type='button'
                  onClick={() => {
                    setShowMenu(false);
                    setShowAbout(true);
                  }}
                  className='block w-full px-4 py-2 text-left text-sm text-white/90 hover:bg-white/10'>
                  {t('menuAbout')}
                </button>
                <button
                  type='button'
                  onClick={() => {
                    setShowMenu(false);
                    setShowDownloadApp(true);
                  }}
                  className='block w-full px-4 py-2 text-left text-sm text-white/90 hover:bg-white/10'>
                  {t('menuDownloadApp')}
                </button>
                {session ? (
                  <button
                    type='button'
                    onClick={handleLogout}
                    className='block w-full px-4 py-2 text-left text-sm text-red-300 hover:bg-white/10'>
                    Sign out
                  </button>
                ) : (
                  <button
                    type='button'
                    onClick={() => {
                      setShowMenu(false);
                      handleGoogleLogin();
                    }}
                    className='block w-full px-4 py-2 text-left text-sm text-white/90 hover:bg-white/10'>
                    Sign in with Google
                  </button>
                )}
              </div>
            )}
          </div>
        </header>

        <p className='mb-3 text-xs text-white/50'>
          {session
            ? `Signed in as ${session.user.email || session.user.id}`
            : 'Guest mode: you can browse recipes. Sign in to manage inventory.'}
        </p>

        {!session && (
          <div className='mb-5 rounded-2xl border border-white/15 bg-white/5 p-4'>
            <p className='mb-2 text-xs uppercase tracking-[0.2em] text-white/45'>
              Sign In For Inventory
            </p>
            <input
              type='email'
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder='you@example.com'
              className='mb-3 w-full rounded-xl border border-white/15 bg-[#0f0f0f] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none'
            />
            <button
              type='button'
              onClick={handleSendMagicLink}
              disabled={!email.trim() || Boolean(setupError)}
              className='w-full rounded-xl bg-[#f4af25] px-4 py-2 font-semibold text-[#18120b] disabled:cursor-not-allowed disabled:opacity-50'>
              Send magic link
            </button>
            <button
              type='button'
              onClick={handleGoogleLogin}
              disabled={Boolean(setupError)}
              className='mt-2 w-full rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50'>
              Continue with Google
            </button>
            {magicLinkSent && (
              <p className='mt-3 text-xs text-green-300'>
                Magic link sent. Please check your inbox.
              </p>
            )}
            {setupError && (
              <p className='mt-2 text-sm text-red-300'>{setupError}</p>
            )}
          </div>
        )}

        <div className='mb-5 flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-white/60'>
          <span>⌕</span>
          <input
            type='search'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('searchPlaceholder')}
            disabled={loading}
            className='min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-white/40 focus:outline-none'
          />
          <button
            type='button'
            onClick={() => setQuery('')}
            aria-label={t('searchClearAria')}
            disabled={!query || loading}
            className='shrink-0 rounded-full px-1 text-lg leading-none text-white/60 transition hover:text-white/95 disabled:cursor-default disabled:opacity-30'>
            ×
          </button>
        </div>

        <p className='mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-white/45'>
          {t('sectionExploreClassics')}
        </p>

        {authError && (
          <p className='mb-4 text-sm text-red-300'>Auth error: {authError}</p>
        )}
        {error && <p className='text-red-300'>Error: {error}</p>}
        {!loading && !error && cocktailCards.length === 0 && (
          <p className='text-white/70'>No data found.</p>
        )}

        <section className='space-y-6'>
          {loading &&
            [0, 1, 2].map((item) => (
              <article key={`skeleton-${item}`} className='animate-pulse'>
                <div className='h-52 w-full rounded-3xl bg-white/10' />
                <div className='mt-3 h-8 w-2/3 rounded-lg bg-white/10' />
                <p className='mt-2 text-xs text-white/40'>
                  {t('loadingCocktail')}
                </p>
              </article>
            ))}

          {!loading &&
            !error &&
            cocktailCards.map(({ row, recommendation }, index) => (
              <article
                key={`${row.name || 'cocktail'}-${index}`}
                className='group'>
                <button
                  type='button'
                  onClick={() => setSelectedCocktail(row)}
                  className='block w-full text-left'>
                  <div className='relative overflow-hidden rounded-3xl border border-white/10 bg-[#121212]'>
                    {row.image_url ? (
                      <img
                        src={row.image_url}
                        alt={row.name}
                        className='h-52 w-full object-cover object-[50%_32%]'
                        loading='lazy'
                      />
                    ) : (
                      <div className='h-52 w-full bg-gradient-to-b from-[#1b1f27] to-[#0d1017]' />
                    )}
                  </div>
                </button>
                <div className='mt-3 flex items-start justify-between gap-2'>
                  <div>
                    <h2 className='text-3xl font-medium leading-none'>
                      {row.name}
                    </h2>
                    {recommendation ? (
                      <p
                        className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${renderStatusClass(
                          recommendation,
                        )}`}>
                        {renderBadgeText(recommendation)}
                      </p>
                    ) : (
                      <p className='mt-2 text-xs text-white/50'>
                        Sign in to see inventory match
                      </p>
                    )}
                  </div>
                </div>
              </article>
            ))}
        </section>
      </div>

      <CocktailDetailSheet
        cocktail={selectedCocktail}
        recommendation={selectedRecommendation}
        open={Boolean(selectedCocktail)}
        onClose={() => setSelectedCocktail(null)}
      />

      <InventorySheet
        open={showInventory}
        onClose={() => setShowInventory(false)}
        ingredients={catalogNames}
        inventory={inventorySet}
        savingName={savingIngredientName}
        onToggleIngredient={handleToggleIngredient}
      />

      <AboutSheet open={showAbout} onClose={() => setShowAbout(false)} />
      <DownloadAppSheet
        open={showDownloadApp}
        onClose={() => setShowDownloadApp(false)}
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
