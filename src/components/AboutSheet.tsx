import { useRef, type TouchEvent } from 'react';

type AboutSheetProps = {
  open: boolean;
  onClose: () => void;
};

export default function AboutSheet({ open, onClose }: AboutSheetProps) {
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
            <h3 className='text-xl font-semibold text-white'>About</h3>
            <p className='leading-relaxed'>
              Dashool
              提供經典調酒的材料與步驟，讓你在手機上也能快速找到想要的配方。
            </p>
            <p className='leading-relaxed'>
              資料整理自公開網路來源，內容僅供參考，請依實際情況調整。
            </p>
            <div className='rounded-2xl border border-white/15 bg-white/5 p-4'>
              <p className='text-sm uppercase tracking-wider text-white/55'>
                Contact
              </p>
              <p className='mt-2 text-sm text-white/75'>
                若有問題、建議或想合作，歡迎來信。
              </p>
              <a
                href='mailto:dojo@dashool.com'
                className='mt-2 inline-block text-lg font-medium text-[#f4af25]'>
                dojo@dashool.com
              </a>
            </div>
          </section>
        </div>
      </section>
    </>
  );
}
