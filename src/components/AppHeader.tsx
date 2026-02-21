import { useI18n } from '../i18n';
import type { AuthSession } from '../services/auth';
import type { Dispatch, SetStateAction } from 'react';

type AppHeaderProps = {
  session: AuthSession | null;
  showMenu: boolean;
  setShowMenu: Dispatch<SetStateAction<boolean>>;
  onGoHome: () => void;
  onOpenArticles: () => void;
  onOpenInventory: () => void;
  onOpenAbout: () => void;
  onOpenDownloadApp: () => void;
  onSignOut: () => void;
  onSignInWithGoogle: () => void;
};

export default function AppHeader({
  session,
  showMenu,
  setShowMenu,
  onGoHome,
  onOpenArticles,
  onOpenInventory,
  onOpenAbout,
  onOpenDownloadApp,
  onSignOut,
  onSignInWithGoogle,
}: AppHeaderProps) {
  const { language, setLanguage, t } = useI18n();

  return (
    <header className='mb-6 flex items-center justify-between'>
      <button
        type='button'
        onClick={onGoHome}
        className='text-3xl font-semibold tracking-tight'>
        <span className='text-[#f4af25]'>D</span>
        <span className='text-white'>ashool</span>
      </button>
      <div className='relative'>
        <button
          type='button'
          aria-label={t('menuOpenAria')}
          onClick={(event) => {
            event.stopPropagation();
            setShowMenu((prev) => !prev);
          }}
          className='flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/80'>
          <svg
            viewBox='0 0 24 24'
            fill='none'
            xmlns='http://www.w3.org/2000/svg'
            className='h-5 w-5'>
            <path
              d='M4 7H20M4 12H20M4 17H20'
              stroke='currentColor'
              strokeWidth='1.8'
              strokeLinecap='round'
            />
          </svg>
        </button>

        {showMenu && (
          <div
            className='absolute right-0 top-12 z-[120] min-w-40 rounded-xl border border-white/15 bg-[#1a1a1a] py-1 shadow-lg'
            onClick={(event) => event.stopPropagation()}>
            {session && (
              <button
                type='button'
                onClick={onOpenInventory}
                className='block w-full px-4 py-2 text-left text-sm text-white/90 hover:bg-white/10'>
                <span className='flex items-center justify-between gap-3'>
                  <span>{t('menuMyInventory')}</span>
                  <span className='rounded-full border border-[#f4af25]/45 bg-[#f4af25]/15 px-2 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-[#f4af25]'>
                    {t('menuBetaBadge')}
                  </span>
                </span>
              </button>
            )}
            <button
              type='button'
              onClick={onOpenArticles}
              className='block w-full px-4 py-2 text-left text-sm text-white/90 hover:bg-white/10'>
              {t('menuArticles')}
            </button>
            <button
              type='button'
              onClick={onOpenAbout}
              className='block w-full px-4 py-2 text-left text-sm text-white/90 hover:bg-white/10'>
              {t('menuAbout')}
            </button>
            <button
              type='button'
              onClick={onOpenDownloadApp}
              className='block w-full px-4 py-2 text-left text-sm text-white/90 hover:bg-white/10'>
              {t('menuDownloadApp')}
            </button>
            <div className='my-1 h-px bg-white/10' />
            <p className='px-3 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45'>
              {t('menuLanguageTitle')}
            </p>
            <div className='grid grid-cols-2 gap-2 px-2 py-1'>
              <button
                type='button'
                onClick={() => {
                  setLanguage('zh-TW');
                  setShowMenu(false);
                }}
                className={`rounded-lg px-2 py-1.5 text-center text-sm hover:bg-white/10 ${
                  language === 'zh-TW'
                    ? 'bg-[#f4af25]/15 text-[#f4af25]'
                    : 'text-white/90'
                }`}>
                {t('menuLanguageZh')}
              </button>
              <button
                type='button'
                onClick={() => {
                  setLanguage('en');
                  setShowMenu(false);
                }}
                className={`rounded-lg px-2 py-1.5 text-center text-sm hover:bg-white/10 ${
                  language === 'en'
                    ? 'bg-[#f4af25]/15 text-[#f4af25]'
                    : 'text-white/90'
                }`}>
                {t('menuLanguageEn')}
              </button>
            </div>
            {session ? (
              <button
                type='button'
                onClick={onSignOut}
                className='block w-full px-4 py-2 text-left text-sm text-red-300 hover:bg-white/10'>
                {t('menuSignOut')}
              </button>
            ) : (
              <button
                type='button'
                onClick={onSignInWithGoogle}
                className='block w-full px-4 py-2 text-left text-sm text-white/90 hover:bg-white/10'>
                {t('authMenuSignInWithGoogle')}
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
