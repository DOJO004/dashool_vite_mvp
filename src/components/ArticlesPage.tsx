import { useI18n } from '../i18n';
import type { Article } from '../types/article';

type ArticlesPageProps = {
  articles: Article[];
  onOpenArticle: (article: Article) => void;
};

export default function ArticlesPage({
  articles,
  onOpenArticle,
}: ArticlesPageProps) {
  const { t } = useI18n();

  return (
    <>
      <header className='mb-6'>
        <h1 className='text-5xl italic leading-none tracking-tight text-[#d4a426]'>
          {t('articlesTitle')}
        </h1>
        <div className='mt-3 h-px w-16 bg-[#d4a426]/60' />
      </header>

      {articles.length === 0 ? (
        <p className='text-sm text-white/60'>{t('articlesEmpty')}</p>
      ) : (
        <ul className='space-y-6'>
          {articles.map((article) => (
            <li key={article.id}>
              <button
                type='button'
                onClick={() => onOpenArticle(article)}
                className='group relative block w-full overflow-hidden rounded-2xl border border-white/10 bg-[#111] text-left'>
                {article.title_image_url ? (
                  <img
                    src={article.title_image_url}
                    alt={article.title}
                    className='h-40 w-full object-cover transition duration-300 group-hover:scale-[1.02]'
                    loading='lazy'
                  />
                ) : (
                  <div className='h-40 w-full bg-gradient-to-br from-[#201509] via-[#140f09] to-[#090b0f]' />
                )}
                <div className='pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/10' />

                <div className='absolute inset-x-0 bottom-0 p-4'>
                  <h2 className='line-clamp-3 text-[34px] font-semibold leading-[1.02] text-white [font-family:Georgia,serif]'>
                    {article.title}
                  </h2>
                  <p className='mt-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d4a426]'>
                    {(article.type || 'Article').toUpperCase()} ·{' '}
                    {(article.reading_time || '6 min read').toUpperCase()}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
