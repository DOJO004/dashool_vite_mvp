import { useI18n } from '../i18n';

type GuestLoginCTAProps = {
  onOpenLogin: () => void;
};

export default function GuestLoginCTA({ onOpenLogin }: GuestLoginCTAProps) {
  const { t } = useI18n();

  return (
    <div className='mb-5'>
      <button
        type='button'
        onClick={onOpenLogin}
        className='w-full rounded-3xl border border-[#7a5b12]/55 bg-[#1f1705] px-4 py-4 text-left shadow-[0_8px_24px_rgba(0,0,0,0.32)]'>
        <span className='flex items-center gap-3'>
          <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e4ad20] text-[#1a1406]'>
            <svg
              viewBox='0 0 24 24'
              fill='none'
              xmlns='http://www.w3.org/2000/svg'
              className='h-5 w-5'>
              <path
                d='M13 6H18V18H13M10 12H3M7 8L3 12L7 16'
                stroke='currentColor'
                strokeWidth='2.2'
                strokeLinecap='round'
                strokeLinejoin='round'
              />
            </svg>
          </span>
          <span className='min-w-0 flex-1'>
            <span className='block text-base font-semibold leading-tight text-[#e4ad20]'>
              {t('authGuestModeTitle')}
            </span>
            <span className='mt-0.5 block text-lg leading-snug text-white/80'>
              {t('authSignInForInventory')}
            </span>
          </span>
        </span>
      </button>
    </div>
  );
}
