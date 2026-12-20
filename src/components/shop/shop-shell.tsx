'use client';

import { ShoppingBagIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { LocaleSwitcher, ThemeToggle } from '@/components/layout/controls';
import { LogoMark } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { useShop } from '@/lib/queries';
import { store, useStored } from '@/lib/stored';
import { cn } from '@/lib/utils';
import { bagCount, bagLines, changeBag, parseBag } from './bag';
import { BagSheet } from './bag-sheet';
import { Emblem } from './product-art';
import styles from './shop.module.css';
import { ShopContext, shopLook } from './storefront';
import { useConsent, useTracker } from './tracker';

const BAG = 'nisba.shop.bag';

const never = () => () => {};
/** False on the server and for the first render, so that remembered choices do not flash. */
const useInBrowser = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

/** Everything around a page of the demo shop: consent first, then the tracker, the bag and the frame. */
export function ShopShell({ children }: { children: ReactNode }) {
  const t = useTranslations('shop');
  const shop = useShop();
  const [consent, choose] = useConsent();
  const { blocked } = useTracker(shop.data?.publicKey);
  const [asking, setAsking] = useState(false);
  const [open, setOpen] = useState(false);
  const inBrowser = useInBrowser();
  const bag = useStored(BAG);
  const products = shop.data?.products;

  const lines = useMemo(() => bagLines(parseBag(bag), products ?? []), [bag, products]);
  const change = useCallback(
    (product: string, by: number) =>
      store(BAG, JSON.stringify(changeBag(parseBag(bag), product, by))),
    [bag],
  );
  const empty = useCallback(() => store(BAG, null), []);
  const answer = (choice: 'yes' | 'no') => {
    choose(choice);
    setAsking(false);
  };

  return (
    <ShopContext
      value={{
        shop,
        lines,
        change,
        empty,
        openBag: () => setOpen(true),
        consent,
        choose: answer,
        blocked,
      }}
    >
      <div
        className={cn(
          shopLook,
          'relative flex min-h-dvh flex-col bg-background text-foreground selection:bg-primary selection:text-primary-foreground',
        )}
      >
        <a
          href="#products"
          className="fixed start-3 top-3 z-50 -translate-y-20 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:translate-y-0"
        >
          {t('skip')}
        </a>
        {inBrowser && (consent === null || asking) ? <ConsentBanner onAnswer={answer} /> : null}
        <DemoBar />
        <Header count={bagCount(lines)} onOpen={() => setOpen(true)} />
        <main className="flex-1">{children}</main>
        <Footer onAsk={() => setAsking(true)} answered={inBrowser && consent !== null} />
        <BagSheet open={open} onOpenChange={setOpen} />
      </div>
    </ShopContext>
  );
}

/** A strip in the look of Nisba, not of the shop: nobody should take this shop for a real one. */
function DemoBar() {
  const t = useTranslations('shop');
  return (
    <div className="dark border-b bg-background text-foreground">
      <div className="mx-auto flex min-h-9 max-w-6xl items-center gap-2.5 px-4 py-1.5 text-[13px] leading-5 sm:px-6">
        <LogoMark className="size-5" />
        <p className="min-w-0 flex-1">{t('bar')}</p>
        <Link
          href="/"
          className="shrink-0 rounded-sm text-truth-text underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/70"
        >
          {t('barLink')}
        </Link>
      </div>
    </div>
  );
}

function Header({ count, onOpen }: { count: number; onOpen: () => void }) {
  const t = useTranslations('shop');
  return (
    <header className="sticky top-0 z-30 border-b bg-background/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 sm:px-6">
        <Link
          href="/shop"
          className="me-auto inline-flex items-center gap-2.5 rounded-md outline-offset-4"
        >
          <Emblem className="size-8 shrink-0 text-(--shop-leaf)" />
          <span className={cn(styles.display, 'text-xl leading-8 whitespace-nowrap sm:text-2xl')}>
            {t('brand')}
          </span>
        </Link>
        <LocaleSwitcher compact />
        <ThemeToggle />
        <Button
          variant="outline"
          className="ms-1.5 rounded-full px-3.5"
          data-action="bag"
          data-count={count}
          aria-label={t('bag.open', { count })}
          onClick={onOpen}
        >
          <ShoppingBagIcon aria-hidden />
          <span className="min-w-3 text-center font-semibold tabular">{count}</span>
        </Button>
      </div>
    </header>
  );
}

/** Both answers look the same and cost the same: one click. */
function ConsentBanner({ onAnswer }: { onAnswer: (choice: 'yes' | 'no') => void }) {
  const t = useTranslations('shop.consent');
  return (
    <section
      data-consent-banner
      aria-labelledby="consent-title"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-3xl animate-rise rounded-2xl border border-input bg-popover p-5 text-popover-foreground shadow-2xl shadow-black/35 sm:flex sm:items-end sm:gap-8 sm:p-6"
    >
      <div className="min-w-0 flex-1">
        <h2 id="consent-title" className={cn(styles.display, 'text-xl leading-7')}>
          {t('title')}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">
          {t('body')}
        </p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-0 sm:w-56 sm:shrink-0">
        <Button size="lg" data-consent-answer="no" onClick={() => onAnswer('no')}>
          {t('no')}
        </Button>
        <Button size="lg" data-consent-answer="yes" onClick={() => onAnswer('yes')}>
          {t('yes')}
        </Button>
      </div>
    </section>
  );
}

function Footer({ onAsk, answered }: { onAsk: () => void; answered: boolean }) {
  const t = useTranslations('shop');
  const link =
    'cursor-pointer rounded-sm text-start underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/70';
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-x-12 gap-y-5 px-4 py-8 text-sm sm:px-6">
        <p className="max-w-md leading-relaxed text-muted-foreground">{t('footer.about')}</p>
        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label={t('brand')}>
          <Link href="/" className={link}>
            {t('footer.nisba')}
          </Link>
          <Link href="/live" className={link}>
            {t('footer.dashboard')}
          </Link>
          {answered ? (
            <button type="button" className={link} data-action="consent" onClick={onAsk}>
              {t('consent.change')}
            </button>
          ) : null}
        </nav>
      </div>
    </footer>
  );
}
