import { useRef, type TouchEvent } from 'react';
import type { Cocktail, Ingredient } from '../types/cocktail';
import type { CocktailRecommendation } from '../services/recommendation';
import type { VolumeUnit } from '../i18n';
import { useI18n } from '../i18n';
import {
  localizeCocktailName,
  localizeCocktailTerm,
  localizeIngredientName,
} from '../cocktailTerms';

type CocktailDetailSheetProps = {
  cocktail: Cocktail | null;
  recommendation: CocktailRecommendation | null;
  open: boolean;
  onClose: () => void;
  onRequestLogin?: () => void;
  onManageInventory?: () => void;
};

function formatIngredientAmount(
  ingredient: Ingredient,
  garnishLabel: string,
  emptyLabel: string,
  volumeUnit: VolumeUnit,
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

  const rawUnit = String(ingredient.unit || '');
  const normalizedUnit = rawUnit.trim().toLowerCase();
  const quantityNumber =
    typeof ingredient.quantity === 'number'
      ? ingredient.quantity
      : Number(String(ingredient.quantity).trim());

  if (
    volumeUnit === 'oz' &&
    normalizedUnit === 'ml' &&
    Number.isFinite(quantityNumber)
  ) {
    const ozValue = quantityNumber / 30;
    const rounded = Math.round(ozValue * 10) / 10;
    const ozText = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    return `${ozText} oz`;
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

function normalizeIngredientKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export default function CocktailDetailSheet({
  cocktail,
  recommendation,
  open,
  onClose,
  onRequestLogin,
  onManageInventory,
}: CocktailDetailSheetProps) {
  const { language, volumeUnit, setVolumeUnit, t } = useI18n();
  const topDragStartY = useRef<number | null>(null);
  const edgeSwipeStart = useRef<{ x: number; y: number } | null>(null);

  function getIngredientDisplayName(ingredient: Ingredient): string {
    return localizeIngredientName(language, ingredient.name);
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

  const ingredientDisplayNameMap = new Map<string, string>();
  cocktail?.ingredients.forEach((ingredient) => {
    const key = normalizeIngredientKey(ingredient.name || '');
    if (!key) return;
    if (ingredientDisplayNameMap.has(key)) return;
    ingredientDisplayNameMap.set(key, getIngredientDisplayName(ingredient));
  });

  function getDisplayNameByRawName(name: string): string {
    const key = normalizeIngredientKey(name);
    return ingredientDisplayNameMap.get(key) || name;
  }

  const localizedCocktailName = cocktail
    ? localizeCocktailName(language, cocktail.name, t)
    : '';
  const englishCocktailName = cocktail?.name || '';
  const showLocalizedCocktailName =
    localizedCocktailName.trim().toLowerCase() !==
    englishCocktailName.trim().toLowerCase();

  function renderStatusLabel(recommendationValue: CocktailRecommendation | null): string {
    if (!recommendationValue) return t('detailStatusNoRecommendation');
    if (recommendationValue.status === 'can_make') {
      return t('detailStatusCanMakeNow');
    }
    if (recommendationValue.status === 'almost') {
      return t('detailStatusAlmostReady').replace(
        '{count}',
        String(recommendationValue.missingIngredients.length),
      );
    }
    return t('detailStatusMissingCount').replace(
      '{count}',
      String(recommendationValue.missingIngredients.length),
    );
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
                  alt={localizedCocktailName}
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
                  {englishCocktailName}
                </h2>
                {showLocalizedCocktailName && (
                  <p className='mt-2 text-sm text-white/75'>
                    {localizedCocktailName}
                  </p>
                )}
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

              <div className='mb-5'>
                <div className='mb-3 flex items-center justify-between'>
                  <h3 className='text-xs font-semibold uppercase tracking-[0.25em] text-white/45'>
                    {t('detailInventoryStatus')}
                  </h3>
                  <button
                    type='button'
                    onClick={() => onManageInventory?.()}
                    aria-label={t('detailInventoryManageAria')}
                    className='flex h-6 w-6 items-center justify-center rounded-full border border-[#f4af25]/35 bg-[#f4af25]/10 text-sm font-semibold text-[#f4af25]'>
                    +
                  </button>
                </div>
                <div className='rounded-2xl border border-white/10 bg-[#151515] p-3'>
                  {recommendation ? (
                    <div className='grid grid-cols-2 gap-3'>
                      <div className='rounded-xl border border-white/5 bg-[#111111] p-3'>
                        <p className='mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40'>
                          {t('detailInventoryHave')}
                        </p>
                        {ownedIngredients.length === 0 ? (
                          <p className='text-xs italic text-white/35'>
                            {t('detailInventoryNoMatchingItems')}
                          </p>
                        ) : (
                          <ul className='flex flex-wrap gap-2'>
                            {ownedIngredients.map((item) => (
                              <li
                                key={`owned-${item}`}
                                className='rounded-full border border-green-400/20 bg-green-400/10 px-2 py-1 text-[11px] font-semibold text-green-300'>
                                {getDisplayNameByRawName(item)}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className='rounded-xl border border-white/5 bg-[#111111] p-3'>
                        <p className='mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40'>
                          {t('detailInventoryNeed')}
                        </p>
                        {recommendation.missingIngredients.length === 0 ? (
                          <p className='text-xs italic text-white/35'>
                            {t('detailInventoryNoMissingItems')}
                          </p>
                        ) : (
                          <ul className='flex flex-wrap gap-2'>
                            {recommendation.missingIngredients.map((item) => (
                              <li
                                key={`missing-${item}`}
                                className='rounded-full border border-[#f4af25]/40 bg-[#f4af25]/12 px-2 py-1 text-[11px] font-semibold text-[#f4af25]'>
                                {getDisplayNameByRawName(item)}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  ) : (
                    <button
                      type='button'
                      onClick={() => onRequestLogin?.()}
                      className='rounded-xl border border-[#f4af25]/35 bg-[#f4af25]/10 px-3 py-2 text-sm font-semibold text-[#f4af25]'>
                      {t('authSignInForInventory')}
                    </button>
                  )}
                </div>
              </div>

              <div className='border-b border-white/10 pb-5'>
                <div className='mb-2 flex items-center justify-between gap-3'>
                  <h3 className='text-xs font-semibold uppercase tracking-[0.25em] text-white/45'>
                    {t('detailIngredients')}
                  </h3>
                  <div className='inline-flex rounded-full border border-white/15 bg-white/5 p-0.5'>
                    <button
                      type='button'
                      onClick={() => setVolumeUnit('ml')}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                        volumeUnit === 'ml'
                          ? 'bg-[#f4af25] text-[#1a1406]'
                          : 'text-white/65'
                      }`}>
                      {t('menuVolumeMl')}
                    </button>
                    <button
                      type='button'
                      onClick={() => setVolumeUnit('oz')}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                        volumeUnit === 'oz'
                          ? 'bg-[#f4af25] text-[#1a1406]'
                          : 'text-white/65'
                      }`}>
                      {t('menuVolumeOz')}
                    </button>
                  </div>
                </div>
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
                            volumeUnit,
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {cocktail.note?.trim() && (
                <div className='border-b border-white/10 py-5'>
                  <div className='rounded-xl border border-white/10 bg-[#171717] px-3 py-3'>
                    <p className='mb-2 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f4af25]'>
                      <span aria-hidden='true'>✨</span>
                      {t('detailProTip')}
                    </p>
                    <p className='whitespace-pre-line text-xs leading-relaxed text-white/75'>
                      {cocktail.note}
                    </p>
                  </div>
                </div>
              )}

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
