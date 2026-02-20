import { useRef, type TouchEvent } from 'react';
import { useI18n } from '../i18n';

type DownloadAppSheetProps = {
  open: boolean;
  onClose: () => void;
};

export default function DownloadAppSheet({
  open,
  onClose,
}: DownloadAppSheetProps) {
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
          <header className='mb-8 flex items-center justify-between'>
            <h2 className='text-2xl font-semibold tracking-tight'>
              <span className='text-[#f4af25]'>D</span>
              <span className='text-white'>ashool</span>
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

          <section className='space-y-5 text-white/85'>
            <h3 className='text-xl font-semibold text-white'>
              {t('downloadTitle')}
            </h3>
            <article className='space-y-5 pb-2 text-[15px] leading-7 tracking-[0.01em] text-white/85'>
              <h4 className='text-2xl font-semibold leading-8 text-white'>
                {t('downloadHeadline')}
              </h4>

              <p className='text-white/80'>
                {t('downloadIntroLine1')}
                <strong className='font-semibold text-white'>
                  {' '}{t('downloadIntroLine2')}
                </strong>
                {t('downloadIntroLine3')}
              </p>

              <p className='whitespace-pre-line text-white/80'>
                {t('downloadInstallLine1')}
                {'\n'}
                {t('downloadInstallLine2')}
              </p>

              <p className='text-white'>
                <strong className='font-semibold'>{t('downloadNoStore')}</strong>
              </p>

              <hr className='border-white/15' />

              <h4 className='text-lg font-semibold leading-7 text-white'>
                {t('downloadWhyTitle')}
              </h4>
              <ul className='list-disc space-y-1 pl-5 text-white/80'>
                <li>{t('downloadWhy1')}</li>
                <li>{t('downloadWhy2')}</li>
                <li>{t('downloadWhy3')}</li>
                <li>{t('downloadWhy4')}</li>
              </ul>

              <p className='whitespace-pre-line text-white/80'>
                {t('downloadWhyClosing1')}
                {'\n'}
                {t('downloadWhyClosing2')}
              </p>

              <hr className='border-white/15' />

              <h4 className='text-lg font-semibold leading-7 text-white'>
                {t('downloadIOS')}
              </h4>
              <p className='text-white/80'>
                {t('downloadIOSHint')}
              </p>
              <ol className='list-decimal space-y-1 pl-5 text-white/80'>
                <li>{t('downloadIOSStep1')}</li>
                <li>{t('downloadIOSStep2')}</li>
                <li>{t('downloadIOSStep3')}</li>
              </ol>
              <p className='text-white/80'>{t('downloadIOSDone')}</p>

              <hr className='border-white/15' />

              <h4 className='text-lg font-semibold leading-7 text-white'>
                {t('downloadAndroid')}
              </h4>
              <p className='text-white/80'>
                {t('downloadAndroidHint')}
              </p>
              <p className='text-white/80'>
                {t('downloadAndroidTip')}
              </p>
              <p className='text-white/80'>{t('downloadOr')}</p>
              <ol className='list-decimal space-y-1 pl-5 text-white/80'>
                <li>{t('downloadAndroidStep1')}</li>
                <li>{t('downloadAndroidStep2')}</li>
                <li>{t('downloadAndroidStep3')}</li>
              </ol>
              <p className='text-white/80'>{t('downloadAndroidDone')}</p>

              <hr className='border-white/15' />

              <h4 className='text-lg font-semibold leading-7 text-white'>
                {t('downloadDesktop')}
              </h4>
              <p className='text-white/80'>
                {t('downloadDesktopHint')}
              </p>
              <p className='text-white/80'>{t('downloadDesktopTip')}</p>
              <p className='whitespace-pre-line text-white/80'>
                {t('downloadDesktopLine1')}
                {'\n'}
                {t('downloadDesktopLine2')}
              </p>
              <p className='whitespace-pre-line text-white/80'>
                {t('downloadDesktopEnd1')}
                {'\n'}
                {t('downloadDesktopEnd2')}
              </p>

              <hr className='border-white/15' />

              <h4 className='text-lg font-semibold leading-7 text-white'>
                {t('downloadReminder')}
              </h4>
              <p className='text-white/80'>{t('downloadReminderHint')}</p>
              <ul className='list-disc space-y-1 pl-5 text-white/80'>
                <li>{t('downloadReminder1')}</li>
                <li>{t('downloadReminder2')}</li>
                <li>{t('downloadReminder3')}</li>
              </ul>
            </article>
          </section>
        </div>
      </section>
    </>
  );
}
