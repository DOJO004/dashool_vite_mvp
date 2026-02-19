import { useRef, type TouchEvent } from 'react';

type DownloadAppSheetProps = {
  open: boolean;
  onClose: () => void;
};

export default function DownloadAppSheet({
  open,
  onClose,
}: DownloadAppSheetProps) {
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
            <h3 className='text-xl font-semibold text-white'>Download App</h3>
            <article className='space-y-5 pb-2 text-[15px] leading-7 tracking-[0.01em] text-white/85'>
              <h4 className='text-2xl font-semibold leading-8 text-white'>
                將網站安裝為 App
              </h4>

              <p className='text-white/80'>
                這個調酒資料庫支援
                <strong className='font-semibold text-white'>
                  {' '}
                  PWA（Progressive Web App）
                </strong>
                。
              </p>

              <p className='whitespace-pre-line text-white/80'>
                你可以將它安裝到手機或電腦，
                {'\n'}
                像原生 App 一樣使用。
              </p>

              <p className='text-white'>
                <strong className='font-semibold'>無需 App Store。</strong>
              </p>

              <hr className='border-white/15' />

              <h4 className='text-lg font-semibold leading-7 text-white'>
                為什麼要安裝？
              </h4>
              <ul className='list-disc space-y-1 pl-5 text-white/80'>
                <li>更快的開啟速度</li>
                <li>全螢幕體驗</li>
                <li>可直接從桌面打開</li>
                <li>未來將支援收藏與個人推薦功能</li>
              </ul>

              <p className='whitespace-pre-line text-white/80'>
                這個網站本來就是設計成「工具」，
                {'\n'}
                安裝後體驗會更完整。
              </p>

              <hr className='border-white/15' />

              <h4 className='text-lg font-semibold leading-7 text-white'>
                iPhone（iOS）
              </h4>
              <p className='text-white/80'>
                請使用{' '}
                <strong className='font-semibold text-white'>Safari</strong>{' '}
                開啟網站。 (Chrome 也可以)
              </p>
              <ol className='list-decimal space-y-1 pl-5 text-white/80'>
                <li>點擊下方「分享」按鈕</li>
                <li>選擇「加入主畫面」</li>
                <li>點擊新增</li>
              </ol>
              <p className='text-white/80'>完成後，圖示會出現在你的主畫面。</p>

              <hr className='border-white/15' />

              <h4 className='text-lg font-semibold leading-7 text-white'>
                Android
              </h4>
              <p className='text-white/80'>
                請使用{' '}
                <strong className='font-semibold text-white'>Chrome</strong>{' '}
                開啟網站。
              </p>
              <p className='text-white/80'>
                若支援安裝，網址列會顯示「安裝 App」提示。
              </p>
              <p className='text-white/80'>或：</p>
              <ol className='list-decimal space-y-1 pl-5 text-white/80'>
                <li>點擊右上角 ⋮</li>
                <li>選擇「安裝應用程式」</li>
                <li>確認安裝</li>
              </ol>
              <p className='text-white/80'>安裝後會出現在 App 清單中。</p>

              <hr className='border-white/15' />

              <h4 className='text-lg font-semibold leading-7 text-white'>
                電腦（Mac / Windows）
              </h4>
              <p className='text-white/80'>
                請使用{' '}
                <strong className='font-semibold text-white'>Chrome</strong>{' '}
                開啟網站。
              </p>
              <p className='text-white/80'>網址列右側會出現安裝圖示。</p>
              <p className='whitespace-pre-line text-white/80'>
                點擊 → 安裝
                {'\n'}
                即可將網站變成獨立桌面應用程式。
              </p>
              <p className='whitespace-pre-line text-white/80'>
                沒有分頁、沒有網址列，
                {'\n'}
                就像真正的桌面 App。
              </p>

              <hr className='border-white/15' />

              <h4 className='text-lg font-semibold leading-7 text-white'>
                小提醒
              </h4>
              <p className='text-white/80'>若沒有看到安裝提示：</p>
              <ul className='list-disc space-y-1 pl-5 text-white/80'>
                <li>請確認使用 Chrome 或 Safari</li>
                <li>重新整理頁面</li>
                <li>確認瀏覽器為最新版本</li>
              </ul>
            </article>
          </section>
        </div>
      </section>
    </>
  );
}
