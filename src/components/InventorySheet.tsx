import { useMemo, useRef, useState, type TouchEvent } from 'react';

type InventorySheetProps = {
  open: boolean;
  onClose: () => void;
  ingredients: string[];
  inventory: Set<string>;
  savingName: string | null;
  onToggleIngredient: (ingredientName: string, nextChecked: boolean) => void;
};

export default function InventorySheet({
  open,
  onClose,
  ingredients,
  inventory,
  savingName,
  onToggleIngredient,
}: InventorySheetProps) {
  const [query, setQuery] = useState('');
  const topDragStartY = useRef<number | null>(null);
  const edgeSwipeStart = useRef<{ x: number; y: number } | null>(null);

  const filteredIngredients = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return ingredients;
    return ingredients.filter((item) => item.toLowerCase().includes(normalized));
  }, [ingredients, query]);

  function handleTopDragStart(event: TouchEvent<HTMLDivElement>) {
    topDragStartY.current = event.touches[0]?.clientY ?? null;
  }

  function handleTopDragEnd(event: TouchEvent<HTMLDivElement>) {
    if (topDragStartY.current === null) return;
    const endY = event.changedTouches[0]?.clientY ?? topDragStartY.current;
    const deltaY = endY - topDragStartY.current;
    topDragStartY.current = null;

    if (deltaY > 70) onClose();
  }

  function handleSheetTouchStart(event: TouchEvent<HTMLElement>) {
    const touch = event.touches[0];
    if (!touch) return;

    if (touch.clientX > 32) {
      edgeSwipeStart.current = null;
      return;
    }

    edgeSwipeStart.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleSheetTouchEnd(event: TouchEvent<HTMLElement>) {
    if (!edgeSwipeStart.current) return;

    const touch = event.changedTouches[0];
    if (!touch) {
      edgeSwipeStart.current = null;
      return;
    }

    const deltaX = touch.clientX - edgeSwipeStart.current.x;
    const deltaY = Math.abs(touch.clientY - edgeSwipeStart.current.y);
    edgeSwipeStart.current = null;

    if (deltaX > 80 && deltaY < 60) onClose();
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity duration-300 ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />

      <section
        className={`fixed inset-x-0 bottom-0 top-4 z-50 mx-auto w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/10 bg-[#121212] transition-transform duration-300 ${
          open ? 'translate-y-0' : 'translate-y-full'
        }`}
        onTouchStart={handleSheetTouchStart}
        onTouchEnd={handleSheetTouchEnd}>
        <div
          className='flex h-8 w-full items-center justify-center'
          onTouchStart={handleTopDragStart}
          onTouchEnd={handleTopDragEnd}>
          <div className='h-1.5 w-12 rounded-full bg-white/30' />
        </div>

        <div className='px-5 pb-10 pt-2'>
          <header className='mb-5 flex items-center justify-between'>
            <h2 className='text-xl font-semibold text-white'>My Inventory</h2>
            <button
              type='button'
              onClick={onClose}
              className='flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/80'>
              <svg
                viewBox='0 0 24 24'
                fill='none'
                xmlns='http://www.w3.org/2000/svg'
                className='h-5 w-5'>
                <path
                  d='M6 9L12 15L18 9'
                  stroke='currentColor'
                  strokeWidth='2.2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
              </svg>
            </button>
          </header>

          <div className='mb-4 rounded-2xl bg-white/10 px-4 py-3 text-white/60'>
            <input
              type='search'
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder='Search ingredient...'
              className='w-full bg-transparent text-base text-white placeholder:text-white/40 focus:outline-none'
            />
          </div>

          <p className='mb-3 text-xs uppercase tracking-[0.2em] text-white/45'>
            Owned {inventory.size} / {ingredients.length}
          </p>

          <ul className='space-y-2'>
            {filteredIngredients.map((name) => {
              const checked = inventory.has(name);
              const saving = savingName === name;

              return (
                <li key={name}>
                  <label className='flex items-center justify-between rounded-xl border border-white/10 px-4 py-3'>
                    <span className='text-sm text-white/85'>{name}</span>
                    <span className='flex items-center gap-2'>
                      {saving && <span className='text-xs text-white/50'>Saving...</span>}
                      <input
                        type='checkbox'
                        checked={checked}
                        disabled={saving}
                        onChange={(event) => onToggleIngredient(name, event.target.checked)}
                        className='h-4 w-4 accent-[#f4af25]'
                      />
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>

          {filteredIngredients.length === 0 && (
            <p className='pt-5 text-sm text-white/60'>No ingredient found.</p>
          )}
        </div>
      </section>
    </>
  );
}
