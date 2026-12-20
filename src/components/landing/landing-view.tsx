'use client';

import { ArrowRightIcon, FlaskConicalIcon, ShoppingBagIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { CreditExplorer } from '@/components/figures/credit-figure';
import { LocaleSwitcher, ThemeToggle } from '@/components/layout/controls';
import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { API_REPO, WEB_REPO } from '@/lib/config';
import { EXAMPLE } from '@/lib/story';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { HowItWorks } from './how';
import { Proof } from './proof';

const PAGE = 'mx-auto w-full max-w-6xl px-4 sm:px-6';
const LIMITS = ['see', 'sure', 'buy', 'read', 'season', 'numbers'] as const;

/** The public start page. Everything on it is text and numbers from lib/story: no API calls. */
export function LandingView() {
  const t = useTranslations('landing');
  return (
    <div className="relative isolate overflow-x-clip">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-[58rem] bg-ink mask-b-from-60%"
      />
      <TopBar />
      <main>
        <Hero />
        <Section title={t('proof.title')} body={t('proof.body')}>
          <Proof />
        </Section>
        <Section title={t('how.title')}>
          <HowItWorks />
        </Section>
        <Section title={t('limits.title')}>
          <ul className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {LIMITS.map((key) => (
              <li key={key} className="border-t pt-4">
                <h3 className="text-[15px] font-semibold">{t(`limits.${key}.title`)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">
                  {t(`limits.${key}.body`)}
                </p>
              </li>
            ))}
          </ul>
        </Section>
        <section className={cn(PAGE, 'pb-20')}>
          <div className="grid grid-cols-1 items-center gap-6 rounded-2xl border panel p-6 sm:p-9 lg:grid-cols-[1fr_auto]">
            <div>
              <h2 className="text-2xl font-semibold text-balance ltr:tracking-tight">
                {t('end.title')}
              </h2>
              <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-pretty text-muted-foreground">
                {t('end.body')}
              </p>
            </div>
            <Doors />
          </div>
        </section>
      </main>
      <footer className="border-t">
        <div
          className={cn(
            PAGE,
            'flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-6 text-[13px] text-muted-foreground',
          )}
        >
          <p>{t('footer.note')}</p>
          <p className="flex flex-wrap gap-x-5 gap-y-1">
            {[
              { href: WEB_REPO, label: t('footer.web') },
              { href: API_REPO, label: t('footer.api') },
            ].map(({ href, label }) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="rounded-sm underline-offset-4 hover:text-foreground hover:underline"
              >
                {label}
              </a>
            ))}
          </p>
        </div>
      </footer>
    </div>
  );
}

function TopBar() {
  const t = useTranslations('nav');
  return (
    <header className={cn(PAGE, 'flex h-16 items-center justify-between gap-2')}>
      <Logo />
      <div className="flex items-center gap-1">
        <LocaleSwitcher />
        <ThemeToggle />
        <Button asChild variant="outline" className="ms-1">
          <Link href="/login">{t('login')}</Link>
        </Button>
      </div>
    </header>
  );
}

function Hero() {
  const t = useTranslations('landing');
  const format = useFormat();
  return (
    <section
      className={cn(
        PAGE,
        'grid grid-cols-1 items-center gap-x-12 gap-y-12 pt-10 pb-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pt-12 lg:pb-28',
      )}
    >
      <div>
        <h1 className="text-[2.6rem] leading-[1.08] font-semibold text-balance sm:text-[3.4rem] ltr:tracking-[-0.03em] rtl:leading-[1.25]">
          {t('title')}
        </h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-pretty text-muted-foreground">
          {t('body')}
        </p>
        <Doors className="mt-8" />
        <p className="mt-6 flex max-w-md items-start gap-2 text-[13px] leading-5 text-pretty text-muted-foreground">
          <FlaskConicalIcon className="mt-0.5 size-4 shrink-0 text-truth-text" aria-hidden />
          {t('simulated')}
        </p>
      </div>
      <section
        aria-labelledby="example-title"
        className="min-w-0 rounded-2xl border panel p-4 shadow-2xl shadow-black/20 sm:p-6"
      >
        <h2 id="example-title" className="text-lg leading-7 font-semibold">
          {t('figure.title')}
        </h2>
        <p className="mb-5 text-[13px] leading-5 text-muted-foreground">
          {t('figure.note', { amount: format.money(EXAMPLE.revenue) })}
        </p>
        <CreditExplorer steps={EXAMPLE.steps} total={EXAMPLE.revenue} caption={EXAMPLE.number} />
      </section>
    </section>
  );
}

/** The two ways in: the dashboards, and the shop that feeds them. */
function Doors({ className }: { className?: string }) {
  const t = useTranslations('landing');
  return (
    <div className={cn('flex flex-wrap gap-2.5', className)}>
      <Button asChild variant="money" size="lg">
        <Link href="/login" data-action="open-demo">
          {t('openDemo')}
          <ArrowRightIcon className="rtl:-scale-x-100" aria-hidden />
        </Link>
      </Button>
      <Button asChild variant="outline" size="lg">
        <Link href="/shop" data-action="open-shop">
          <ShoppingBagIcon aria-hidden />
          {t('openShop')}
        </Link>
      </Button>
    </div>
  );
}

function Section({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return (
    <section className={cn(PAGE, 'pb-20 lg:pb-28')}>
      <h2 className="text-3xl leading-10 font-semibold text-balance ltr:tracking-tight">{title}</h2>
      {body ? (
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground">
          {body}
        </p>
      ) : null}
      <div className="mt-9">{children}</div>
    </section>
  );
}
