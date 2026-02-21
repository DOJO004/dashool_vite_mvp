import { useRef, type TouchEvent } from 'react';
import { useI18n } from '../i18n';
import type { Article, ArticleBlock, ArticleRichText } from '../types/article';

type ArticleSheetProps = {
  open: boolean;
  onClose: () => void;
  article: Article | null;
};

export default function ArticleSheet({
  open,
  onClose,
  article,
}: ArticleSheetProps) {
  const { t } = useI18n();
  const topDragStartY = useRef<number | null>(null);
  const edgeSwipeStart = useRef<{ x: number; y: number } | null>(null);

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

  function richTextToPlain(richText: unknown): string {
    if (!Array.isArray(richText)) return '';
    return (richText as ArticleRichText[])
      .map((item) => item.plain_text || '')
      .join('');
  }

  function renderBlocks(blocks: ArticleBlock[], depth = 0) {
    return blocks.map((block) => {
      const key = `${depth}-${block.id}`;
      const text = richTextToPlain(block.data?.rich_text);
      const caption = richTextToPlain(block.data?.caption);

      if (block.type === 'heading_1') {
        return (
          <h4 key={key} className='mt-3 text-xl font-semibold text-white'>
            {text}
          </h4>
        );
      }
      if (block.type === 'heading_2') {
        return (
          <h4 key={key} className='mt-3 text-lg font-semibold text-white'>
            {text}
          </h4>
        );
      }
      if (block.type === 'heading_3') {
        return (
          <h4 key={key} className='mt-3 text-base font-semibold text-white'>
            {text}
          </h4>
        );
      }
      if (block.type === 'quote') {
        return (
          <blockquote
            key={key}
            className='my-2 border-l-2 border-[#f4af25]/65 pl-3 text-sm italic text-white/80'>
            {text}
          </blockquote>
        );
      }
      if (block.type === 'paragraph') {
        if (!text.trim()) {
          return <div key={key} className='h-4' aria-hidden='true' />;
        }
        return (
          <p key={key} className='text-sm leading-relaxed text-white/78'>
            {text}
          </p>
        );
      }
      if (block.type === 'bulleted_list_item') {
        return (
          <p key={key} className='text-sm leading-relaxed text-white/78'>
            • {text}
          </p>
        );
      }
      if (block.type === 'numbered_list_item') {
        return (
          <p key={key} className='text-sm leading-relaxed text-white/78'>
            {text}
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
                {caption}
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
            <p className='text-sm leading-relaxed text-white/78'>{text}</p>
          )}
          {children}
        </div>
      );
    });
  }

  function renderContent(content: Article['content']) {
    if (typeof content === 'string') {
      return (
        <p className='whitespace-pre-line text-sm leading-relaxed text-white/75'>
          {content}
        </p>
      );
    }
    if (!Array.isArray(content) || content.length === 0) {
      return null;
    }
    return <div className='space-y-2'>{renderBlocks(content)}</div>;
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
            <h2 className='text-xl font-semibold text-white'>
              {article?.title || t('articlesTitle')}
            </h2>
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

          {!article ? (
            <p className='text-sm text-white/60'>{t('articlesEmpty')}</p>
          ) : (
            <article className='rounded-2xl border border-white/10 bg-white/[0.03] p-4'>
              <div className='mt-2'>{renderContent(article.content)}</div>
            </article>
          )}
        </div>
      </section>
    </>
  );
}
