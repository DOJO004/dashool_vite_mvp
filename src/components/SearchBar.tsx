import { useI18n } from '../i18n';

type SearchBarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  loading: boolean;
  onClear: () => void;
};

export default function SearchBar({
  query,
  onQueryChange,
  loading,
  onClear,
}: SearchBarProps) {
  const { t } = useI18n();

  return (
    <div className='mb-5 flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-white/60'>
      <span>⌕</span>
      <input
        type='search'
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder={t('searchPlaceholder')}
        disabled={loading}
        className='min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-white/40 focus:outline-none'
      />
      <button
        type='button'
        onClick={onClear}
        aria-label={t('searchClearAria')}
        disabled={!query || loading}
        className='shrink-0 rounded-full px-1 text-lg leading-none text-white/60 transition hover:text-white/95 disabled:cursor-default disabled:opacity-30'>
        ×
      </button>
    </div>
  );
}
