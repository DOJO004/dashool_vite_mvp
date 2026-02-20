import { useRef, type TouchEvent } from 'react';
import type { Cocktail, Ingredient } from '../types/cocktail';
import type { CocktailRecommendation } from '../services/recommendation';
import { useI18n } from '../i18n';
import { localizeCocktailTerm } from '../cocktailTerms';

type CocktailDetailSheetProps = {
  cocktail: Cocktail | null;
  recommendation: CocktailRecommendation | null;
  open: boolean;
  onClose: () => void;
};

function formatIngredientAmount(
  ingredient: Ingredient,
  garnishLabel: string,
  emptyLabel: string,
) {
  if (
    ingredient.quantity === null ||
    ingredient.quantity === undefined ||
    ingredient.quantity === ''
  ) {
    return ingredient.unit?.toLowerCase().includes('garnish')
      ? garnishLabel
      : emptyLabel;
  }

  return `${ingredient.quantity}${ingredient.unit ? ` ${ingredient.unit}` : ''}`;
}

function parseInstructionSteps(step: string[] | string | null): string[] {
  if (!step) return [];

  if (Array.isArray(step)) {
    return step
      .map((line) => String(line).trim())
      .filter(Boolean)
      .map((line) => line.replace(/^\d+\.\s*/, ''));
  }

  const trimmed = step.trim();
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed
          .map((line) => String(line).trim())
          .filter(Boolean)
          .map((line) => line.replace(/^\d+\.\s*/, ''));
      }
    } catch {
      // Fallback to line-splitting for non-JSON strings.
    }
  }

  return step
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^\d+\.\s*/, ''));
}

function valueOrUndefined(
  value: string | null | undefined,
  emptyValueLabel: string,
): string {
  return value && value.trim() ? value : emptyValueLabel;
}

function formatPrepTimeValue(
  value: string | null | undefined,
  language: 'zh-TW' | 'en',
): string | null {
  if (!value?.trim()) return null;

  const trimmed = value.trim();
  if (language === 'zh-TW') {
    if (/(分鐘|min|minute)/i.test(trimmed)) {
      return trimmed.replace(/min(ute)?s?/gi, '分鐘');
    }
    return `${trimmed} 分鐘`;
  }

  if (/(分鐘|min|minute)/i.test(trimmed)) {
    return trimmed.replace(/分鐘/g, 'min');
  }
  return `${trimmed} min`;
}

function renderStatusLabel(
  recommendation: CocktailRecommendation | null,
): string {
  if (!recommendation) return 'No recommendation';
  if (recommendation.status === 'can_make') return 'Can make now';
  if (recommendation.status === 'almost') {
    return `Almost ready (missing ${recommendation.missingIngredients.length})`;
  }
  return `Missing ${recommendation.missingIngredients.length}`;
}

export default function CocktailDetailSheet({
  cocktail,
  recommendation,
  open,
  onClose,
}: CocktailDetailSheetProps) {
  const { language, t } = useI18n();
  const topDragStartY = useRef<number | null>(null);
  const edgeSwipeStart = useRef<{ x: number; y: number } | null>(null);

  function getIngredientDisplayName(ingredient: Ingredient): string {
    if (language === 'zh-TW' && ingredient.name_zhtw?.trim()) {
      return ingredient.name_zhtw.trim();
    }
    return ingredient.name;
  }

  function handleTopDragStart(event: TouchEvent<HTMLDivElement>) {
    topDragStartY.current = event.touches[0]?.clientY ?? null;
  }

  function handleTopDragEnd(event: TouchEvent<HTMLDivElement>) {
    if (topDragStartY.current === null) return;
    const endY = event.changedTouches[0]?.clientY ?? topDragStartY.current;
    const deltaY = endY - topDragStartY.current;
    topDragStartY.current = null;

    if (deltaY > 70) {
      onClose();
    }
  }

  function handleSheetTouchStart(event: TouchEvent<HTMLElement>) {
    const touch = event.touches[0];
    if (!touch) return;

    const nearLeftEdge = touch.clientX <= 32;
    if (!nearLeftEdge) {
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

    if (deltaX > 80 && deltaY < 60) {
      onClose();
    }
  }

  const ownedIngredients = recommendation
    ? recommendation.requiredIngredients.filter(
        (item) => !recommendation.missingIngredients.includes(item),
      )
    : [];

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
        {cocktail && (
          <>
            <div
              className='flex h-8 w-full items-center justify-center'
              onTouchStart={handleTopDragStart}
              onTouchEnd={handleTopDragEnd}>
              <div className='h-1.5 w-12 rounded-full bg-white/30' />
            </div>

            <div className='relative'>
              {cocktail.image_url ? (
                <img
                  src={cocktail.image_url}
                  alt={cocktail.name}
                  className='h-80 w-full object-cover'
                />
              ) : (
                <div className='h-80 w-full bg-[#121212]' />
              )}

              <div className='absolute inset-0 bg-gradient-to-b from-black/30 via-black/35 to-[#121212]' />

              <div className='absolute left-4 right-4 top-4 flex items-center justify-between'>
                <button
                  type='button'
                  onClick={onClose}
                  className='flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-xl text-white'>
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
              </div>

              <div className='absolute bottom-5 left-4 right-4'>
                <h2 className='text-5xl font-semibold leading-none'>
                  {cocktail.name}
                </h2>
                <p className='mt-3 inline-flex rounded-full bg-black/45 px-3 py-1 text-xs font-semibold text-[#f4af25]'>
                  {renderStatusLabel(recommendation)}
                </p>
              </div>
            </div>

            <div className='px-4 pb-28'>
              <div className='mb-6 grid grid-cols-4 gap-2 border-b border-white/10 pb-4 pt-5'>
                <div>
                  <p className='text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40'>
                    {t('detailPrepTime')}
                  </p>
                  <p className='mt-1 text-sm font-semibold'>
                    {valueOrUndefined(
                      formatPrepTimeValue(cocktail.prep_time, language),
                      t('detailValueNA'),
                    )}
                  </p>
                </div>
                <div>
                  <p className='text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40'>
                    {t('detailStrength')}
                  </p>
                  <p className='mt-1 text-sm font-semibold'>
                    {valueOrUndefined(
                      localizeCocktailTerm(
                        language,
                        'strength',
                        cocktail.strength,
                      ),
                      t('detailValueNA'),
                    )}
                  </p>
                </div>
                <div>
                  <p className='text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40'>
                    {t('detailMethod')}
                  </p>
                  <p className='mt-1 text-sm font-semibold'>
                    {valueOrUndefined(
                      localizeCocktailTerm(language, 'method', cocktail.method),
                      t('detailValueNA'),
                    )}
                  </p>
                </div>
                <div>
                  <p className='text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40'>
                    {t('detailGlass')}
                  </p>
                  <p className='mt-1 text-sm font-semibold'>
                    {valueOrUndefined(
                      localizeCocktailTerm(
                        language,
                        'glass',
                        cocktail.glass_type,
                      ),
                      t('detailValueNA'),
                    )}
                  </p>
                </div>
              </div>

              <div className='mb-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4'>
                <h3 className='mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/45'>
                  Inventory Match
                </h3>
                {recommendation ? (
                  <>
                    <p className='text-sm text-white/80'>
                      Owned {ownedIngredients.length} / Required{' '}
                      {recommendation.requiredIngredients.length}
                    </p>
                    {recommendation.missingIngredients.length > 0 ? (
                      <p className='mt-2 text-sm text-[#f4af25]'>
                        Missing: {recommendation.missingIngredients.join(', ')}
                      </p>
                    ) : (
                      <p className='mt-2 text-sm text-green-300'>
                        All required ingredients are available.
                      </p>
                    )}
                  </>
                ) : (
                  <p className='text-sm text-white/70'>
                    Sign in to view your inventory match for this cocktail.
                  </p>
                )}
              </div>

              <div className='border-b border-white/10 pb-5'>
                <h3 className='mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/45'>
                  {t('detailIngredients')}
                </h3>
                {cocktail.ingredients.length === 0 ? (
                  <p className='text-sm text-white/60'>
                    {t('detailNoIngredients')}
                  </p>
                ) : (
                  <ul className='divide-y divide-white/10'>
                    {cocktail.ingredients.map((ingredient, index) => (
                      <li
                        key={`${ingredient.name}-${index}`}
                        className='flex items-center justify-between py-3 text-sm'>
                        <span className='text-white/85'>
                          {getIngredientDisplayName(ingredient)}
                        </span>
                        <span className='font-semibold text-[#f4af25]'>
                          {formatIngredientAmount(
                            ingredient,
                            t('detailAmountGarnish'),
                            t('detailAmountEmpty'),
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className='pt-5'>
                <h3 className='mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/45'>
                  {t('detailInstructions')}
                </h3>
                <ol className='space-y-4'>
                  {parseInstructionSteps(cocktail.step).map((line, index) => (
                    <li key={`${line}-${index}`} className='flex gap-3 text-sm'>
                      <span className='w-7 shrink-0 font-bold text-[#f4af25]'>
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <p className='leading-relaxed text-white/78'>{line}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </>
        )}
      </section>
    </>
  );
}
