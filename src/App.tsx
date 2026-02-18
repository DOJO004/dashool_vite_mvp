import { useEffect, useState } from 'react';
import CocktailDetailSheet from './components/CocktailDetailSheet';
import type { Cocktail } from './types/cocktail';

function App() {
  const [rows, setRows] = useState<Cocktail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCocktail, setSelectedCocktail] = useState<Cocktail | null>(null);

  useEffect(() => {
    async function loadNotionData() {
      try {
        const response = await fetch('/notion-data.json');
        if (!response.ok) {
          throw new Error(
            `Failed to load notion-data.json (${response.status})`,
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
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    document.body.style.overflow = selectedCocktail ? 'hidden' : '';

    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedCocktail]);

  const cocktails = rows.filter((row) => row.published);
  const normalizedQuery = debouncedQuery.trim().toLowerCase();
  const filteredCocktails = cocktails.filter((row) =>
    row.name.toLowerCase().includes(normalizedQuery),
  );

  return (
    <main className='min-h-screen bg-[#040507] text-white'>
      <div className='mx-auto flex w-full max-w-md flex-col px-5 pb-28 pt-6'>
        <header className='mb-6 flex items-center justify-between'>
          <h1 className='text-3xl font-semibold tracking-tight'>dashool</h1>
        </header>

        <div className='mb-5 flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-white/60'>
          <span>⌕</span>
          <input
            type='search'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder='Search cocktails...'
            className='w-full bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none'
          />
        </div>

        <p className='mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-white/45'>
          Explore Classics
        </p>

        {loading && <p className='text-white/70'>Loading...</p>}
        {error && <p className='text-red-300'>Error: {error}</p>}
        {!loading && !error && filteredCocktails.length === 0 && (
          <p className='text-white/70'>No data found.</p>
        )}

        <section className='space-y-6'>
          {!loading &&
            !error &&
            filteredCocktails.map((row, index) => (
              <article
                key={`${row.name || 'cocktail'}-${index}`}
                className='group'>
                <button
                  type='button'
                  onClick={() => setSelectedCocktail(row)}
                  className='block w-full text-left'>
                  <div className='relative overflow-hidden rounded-3xl border border-white/10 bg-[#0b0d11]'>
                    {row.image_url ? (
                      <img
                        src={row.image_url}
                        alt={row.name}
                        className='h-52 w-full object-cover'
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
                  </div>
                </div>
              </article>
            ))}
        </section>
      </div>

      <CocktailDetailSheet
        cocktail={selectedCocktail}
        open={Boolean(selectedCocktail)}
        onClose={() => setSelectedCocktail(null)}
      />
    </main>
  );
}

export default App;
