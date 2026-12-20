import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

/** Two streams of credit that meet in one order. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7 shrink-0', className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0b1220" />
      <rect x=".5" y=".5" width="31" height="31" rx="7.5" fill="none" stroke="#24324d" />
      <g fill="none" strokeLinecap="round" strokeWidth="3">
        <path d="M6.5 23C14.5 23 13.5 16 22 16" stroke="#5fdcef" />
        <path d="M6.5 9C14.5 9 13.5 16 22 16" stroke="#f7b955" />
      </g>
      <circle cx="23.6" cy="16" r="3.4" fill="#fff" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  const t = useTranslations('common');
  return (
    <span className={cn('inline-flex items-center gap-2.5 text-base font-semibold', className)}>
      <LogoMark />
      {t('product')}
    </span>
  );
}
