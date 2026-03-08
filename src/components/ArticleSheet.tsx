import { useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { useI18n } from '../i18n';
import type { Article, ArticleBlock, ArticleRichText } from '../types/article';

type ArticleSheetProps = {
  open: boolean;
  onClose: () => void;
  article: Article | null;
};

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

  const fallbackSlug = article.id.replace(/-/g, '') || article.id;
  return buildArticlePathFromValue(fallbackSlug) || '/articles';
}

export default function ArticleSheet({
  open,
  onClose,
  article,
}: ArticleSheetProps) {
  const { t } = useI18n();
  const topDragStartY = useRef<number | null>(null);
  const edgeSwipeStart = useRef<{ x: number; y: number } | null>(null);
  const [shareMessage, setShareMessage] = useState<string | null>(null);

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

  function richTextToPlain(richText: unknown): string {
    if (!Array.isArray(richText)) return '';
    return (richText as ArticleRichText[])
      .map((item) => item.plain_text || '')
      .join('');
  }

  function renderRichText(richText: unknown): ReactNode {
    if (!Array.isArray(richText)) return null;

    return (richText as ArticleRichText[]).map((item, index) => {
      const text = item?.plain_text || '';
      if (!text) return null;

      let content: ReactNode = text;
      if (item.annotations?.code) {
        content = (
          <code className='rounded bg-white/10 px-1 py-0.5 font-mono text-[0.95em] text-[#f3d37a]'>
            {content}
          </code>
        );
      }
      if (item.annotations?.bold) {
        content = <strong className='font-semibold text-white'>{content}</strong>;
      }
      if (item.annotations?.italic) {
        content = <em>{content}</em>;
      }
      if (item.annotations?.underline) {
        content = <span className='underline underline-offset-2'>{content}</span>;
      }
      if (item.annotations?.strikethrough) {
        content = <span className='line-through'>{content}</span>;
      }

      if (item?.href) {
        return (
          <a
            key={`rt-${index}-${item.href}`}
            href={item.href}
            target='_blank'
            rel='noreferrer noopener'
            className='text-[#d4a426] underline underline-offset-2 hover:text-[#e7bc53]'>
            {content}
          </a>
        );
      }

      return <span key={`rt-${index}`}>{content}</span>;
    });
  }

  function renderBlocks(blocks: ArticleBlock[], depth = 0) {
    return blocks.map((block) => {
      const key = `${depth}-${block.id}`;
      const text = richTextToPlain(block.data?.rich_text);
      const caption = richTextToPlain(block.data?.caption);

      if (block.type === 'heading_1') {
        return (
          <h4 key={key} className='mt-3 text-xl font-semibold text-white'>
            {renderRichText(block.data?.rich_text)}
          </h4>
        );
      }
      if (block.type === 'heading_2') {
        return (
          <h4 key={key} className='mt-3 text-lg font-semibold text-white'>
            {renderRichText(block.data?.rich_text)}
          </h4>
        );
      }
      if (block.type === 'heading_3') {
        return (
          <h4 key={key} className='mt-3 text-base font-semibold text-white'>
            {renderRichText(block.data?.rich_text)}
          </h4>
        );
      }
      if (block.type === 'quote') {
        return (
          <blockquote
            key={key}
            className='my-4 border-l-2 border-[#f4af25]/65 pl-3 text-base italic text-white/80'>
            {renderRichText(block.data?.rich_text)}
          </blockquote>
        );
      }
      if (block.type === 'paragraph') {
        if (!text.trim()) {
          return <div key={key} className='h-4' aria-hidden='true' />;
        }
        return (
          <p key={key} className='text-base leading-loose text-white/78'>
            {renderRichText(block.data?.rich_text)}
          </p>
        );
      }
      if (block.type === 'bulleted_list_item') {
        return (
          <p key={key} className='text-base leading-loose text-white/78'>
            <span className='mr-1 text-[#d4a426]'>•</span>
            {renderRichText(block.data?.rich_text)}
          </p>
        );
      }
      if (block.type === 'numbered_list_item') {
        return (
          <p key={key} className='text-base leading-loose text-white/78'>
            {renderRichText(block.data?.rich_text)}
          </p>
        );
      }
      if (block.type === 'image') {
        const image = block.data?.image as Record<string, unknown> | undefined;
        const url = (image?.url as string) || '';
        if (!url) return null;
        return (
          <figure
            key={key}
            className='my-3 overflow-hidden rounded-xl border border-white/10'>
            <img
              src={url}
              alt={caption || 'article-image'}
              className='w-full object-cover'
            />
            {caption && (
              <figcaption className='px-3 py-2 text-xs text-white/55'>
                {renderRichText(block.data?.caption)}
              </figcaption>
            )}
          </figure>
        );
      }
      if (block.type === 'divider') {
        return <hr key={key} className='my-3 border-white/10' />;
      }

      const children = block.children?.length
        ? renderBlocks(block.children, depth + 1)
        : null;
      return (
        <div key={key} className='space-y-2'>
          {text && (
            <p className='text-base leading-loose text-white/78'>
              {renderRichText(block.data?.rich_text)}
            </p>
          )}
          {children}
        </div>
      );
    });
  }

  function renderContent(content: Article['content']) {
    if (typeof content === 'string') {
      return (
        <p className='whitespace-pre-line text-base leading-loose text-white/75'>
          {content}
        </p>
      );
    }
    if (!Array.isArray(content) || content.length === 0) {
      return null;
    }
    return <div className='space-y-2'>{renderBlocks(content)}</div>;
  }

  async function handleShare() {
    if (!article) return;
    const shareUrl = `${window.location.origin}${getArticlePath(article)}`;
    const shareData = {
      title: article.title,
      text: article.title,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareMessage(t('articlesShareCopied'));
      window.setTimeout(() => setShareMessage(null), 1800);
    } catch {
      setShareMessage(t('articlesShareFailed'));
      window.setTimeout(() => setShareMessage(null), 1800);
    }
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
          <header className='mb-5 flex items-center justify-end'>
            <div className='flex items-center gap-2'>
              <button
                type='button'
                onClick={handleShare}
                aria-label={t('articlesShare')}
                className='flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/90'>
                <svg
                  viewBox='0 0 24 24'
                  fill='none'
                  xmlns='http://www.w3.org/2000/svg'
                  className='h-5 w-5'>
                  <path
                    d='M7 12V18C7 18.5523 7.44772 19 8 19H16C16.5523 19 17 18.5523 17 18V12'
                    stroke='currentColor'
                    strokeWidth='1.8'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                  />
                  <path
                    d='M12 15V5M12 5L8.5 8.5M12 5L15.5 8.5'
                    stroke='currentColor'
                    strokeWidth='1.8'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                  />
                </svg>
              </button>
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
            </div>
          </header>
          {shareMessage && (
            <p className='mb-3 text-xs text-white/65'>{shareMessage}</p>
          )}

          {!article ? (
            <p className='text-base text-white/60'>{t('articlesEmpty')}</p>
          ) : (
            <article className='space-y-4'>
              <div className='text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d4a426]'>
                {(article.category || 'Article').toUpperCase()} ·{' '}
                {(article.reading_time || '6 min read').toUpperCase()}
              </div>

              <h2 className='text-[31px] leading-tight font-semibold text-white'>
                {article.title}
              </h2>

              {article.cover ? (
                <figure className='overflow-hidden rounded-2xl border border-white/10 bg-white/5'>
                  <img
                    src={article.cover}
                    alt={article.title}
                    className='aspect-video w-full object-cover'
                    loading='lazy'
                  />
                </figure>
              ) : null}

              <div className='rounded-2xl border border-white/10 bg-white/[0.03] p-4'>
                <div className='mt-1'>{renderContent(article.content)}</div>
              </div>
            </article>
          )}
        </div>
      </section>
    </>
  );
}
