import { useRef, type TouchEvent } from 'react';
import { useI18n } from '../i18n';

type LoginSheetProps = {
  open: boolean;
  onClose: () => void;
  email: string;
  onEmailChange: (value: string) => void;
  onSendMagicLink: () => void;
  onContinueWithGoogle: () => void;
  canSendMagicLink: boolean;
  setupError: string | null;
  magicLinkSent: boolean;
};

export default function LoginSheet({
  open,
  onClose,
  email,
  onEmailChange,
  onSendMagicLink,
  onContinueWithGoogle,
  canSendMagicLink,
  setupError,
  magicLinkSent,
}: LoginSheetProps) {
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
        className={`fixed inset-x-0 bottom-0 top-20 z-50 mx-auto w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/10 bg-[#121212] transition-transform duration-300 ${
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

        <div className='px-5 pb-8 pt-2'>
          <h2 className='mb-4 text-lg font-semibold text-white'>
            {t('authSignInForInventory')}
          </h2>
          <input
            type='email'
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
            placeholder={t('authEmailPlaceholder')}
            className='mb-3 w-full rounded-xl border border-white/15 bg-[#0f0f0f] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none'
          />
          <button
            type='button'
            onClick={onSendMagicLink}
            disabled={!canSendMagicLink}
            className='w-full rounded-xl bg-[#f4af25] px-4 py-2 font-semibold text-[#18120b] disabled:cursor-not-allowed disabled:opacity-50'>
            {t('authSendMagicLink')}
          </button>
          <button
            type='button'
            onClick={onContinueWithGoogle}
            disabled={Boolean(setupError)}
            className='mt-2 w-full rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50'>
            {t('authContinueWithGoogle')}
          </button>
          {magicLinkSent && (
            <p className='mt-3 text-xs text-green-300'>{t('authMagicLinkSent')}</p>
          )}
          {setupError && <p className='mt-2 text-sm text-red-300'>{setupError}</p>}
        </div>
      </section>
    </>
  );
}
