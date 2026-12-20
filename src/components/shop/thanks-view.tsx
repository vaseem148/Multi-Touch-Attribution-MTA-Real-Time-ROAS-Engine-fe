'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRightIcon, EyeOffIcon, Loader2Icon, RouteOffIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useState } from 'react';
import { CreditExplorer } from '@/components/figures/credit-figure';
import { ErrorState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getPathname, Link } from '@/i18n/navigation';
import { ApiError, api } from '@/lib/api/client';
import type { OwnJourney, ShopOrder } from '@/lib/api/types';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { ownSteps } from './journey';
import { Emblem, ProductPicture } from './product-art';
import styles from './shop.module.css';
import { useProductText, useStorefront } from './storefront';

/** The order is usually worked off within a second. After a while the page says that it is slow. */
const POLL_MS = 700;
const SLOW_MS = 12_000;

function useShopOrder(token: string) {
  return useQuery({
    queryKey: ['shop-order', token],
    queryFn: ({ signal }) =>
      api<ShopOrder>(`/shop/orders/${encodeURIComponent(token)}`, { signal }),
    refetchInterval: (query) => (query.state.error || query.state.data?.journey ? false : POLL_MS),
    staleTime: Infinity,
  });
}

/** True once `ms` have passed while the component is on screen. */
function useAfter(ms: number) {
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setPassed(true), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return passed;
}

export function ThanksView({ token }: { token: string }) {
  const t = useTranslations('shop.thanks');
  const query = useShopOrder(token);
  const order = query.data;

  if (!order && query.isError) {
    const missing = query.error instanceof ApiError && query.error.status === 404;
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        {missing ? (
          <>
            <Emblem className="mx-auto size-12 text-(--shop-leaf)" />
            <h1 className={cn(styles.display, 'mt-5 text-3xl')}>{t('missingTitle')}</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              {t('missingBody')}
            </p>
            <Button asChild size="lg" className="mt-6">
              <Link href="/shop">{t('back')}</Link>
            </Button>
          </>
        ) : (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12">
      <header className="max-w-3xl">
        <h1
          className={cn(
            styles.display,
            'text-[2rem] leading-[1.15] text-balance sm:text-[2.6rem] rtl:leading-[1.4]',
          )}
        >
          {t('title')}
        </h1>
        {order ? (
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            {t('subtitle', { id: order.orderId })}
          </p>
        ) : (
          <Skeleton className="mt-4 h-5 w-80 max-w-full" />
        )}
      </header>
      <div className="mt-8 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <Behind>
          {order?.journey ? <Journey order={order} journey={order.journey} /> : <Waiting />}
        </Behind>
        <aside className="grid grid-cols-1 gap-5 sm:max-lg:grid-cols-2">
          {order ? <Receipt order={order} /> : <Skeleton className="h-64 rounded-2xl" />}
          {order ? <Dashboard orderId={order.orderId} /> : null}
        </aside>
      </div>
    </div>
  );
}

/** A panel that belongs to Nisba and not to the shop. */
const Behind = ({ children }: { children: ReactNode }) => (
  <section
    aria-live="polite"
    className="dark min-w-0 rounded-2xl border bg-background bg-ink p-4 text-foreground shadow-xl shadow-black/20 sm:p-7"
  >
    {children}
  </section>
);

function Waiting() {
  const t = useTranslations('shop.thanks');
  const slow = useAfter(SLOW_MS);
  return (
    <div className="grid min-h-96 place-content-center justify-items-center gap-3 text-center">
      <Loader2Icon className="size-6 animate-spin text-truth" aria-hidden />
      <p className="text-lg font-semibold">{slow ? t('slow') : t('waiting')}</p>
      <p className="max-w-sm text-sm text-muted-foreground">
        {slow ? t('slowBody') : t('waitingBody')}
      </p>
    </div>
  );
}

function Journey({ order, journey }: { order: ShopOrder; journey: OwnJourney }) {
  const t = useTranslations('shop.thanks');
  const format = useFormat();
  const locale = useLocale();
  const { consent, choose } = useStorefront();
  const own = journey.steps.length;
  const others = journey.otherDevices;
  const adLink = `${getPathname({ href: '/shop', locale })}#ads`;

  if (!own && !others) {
    const refused = consent !== 'yes';
    const Icon = refused ? EyeOffIcon : RouteOffIcon;
    return (
      <div
        data-journey="none"
        className="grid min-h-80 place-content-center justify-items-center gap-3 py-8 text-center"
      >
        <span className="grid size-12 place-items-center rounded-xl border bg-card">
          <Icon className="size-5 text-muted-foreground" aria-hidden />
        </span>
        <h2 className="text-xl font-semibold text-balance">
          {refused ? t('refusedTitle') : t('noneTitle')}
        </h2>
        <p className="max-w-lg text-[15px] leading-relaxed text-pretty text-muted-foreground">
          {refused ? t('refusedBody') : t('noneBody')}
        </p>
        <Button asChild variant="money" className="mt-2">
          <Link href="/shop" onClick={() => choose('yes')}>
            {refused ? t('allow') : t('back')}
          </Link>
        </Button>
      </div>
    );
  }

  const steps = ownSteps(journey, order.total, {
    name: t('others'),
    hint: t('othersHint', { count: others }),
  });
  return (
    <div data-journey={own}>
      <h2 className="text-xl leading-7 font-semibold ltr:tracking-tight">{t('journey')}</h2>
      <p className="mt-1 mb-5 max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground">
        {own + others === 1
          ? t('one')
          : t('many', { count: own + others, total: format.money(order.total) })}
      </p>
      <CreditExplorer steps={steps} total={order.total} caption={order.orderId} />
      <div className="mt-6 grid gap-2 border-t pt-4 text-[13px] leading-5 text-muted-foreground">
        {others ? <p data-note="others">{t('othersNote')}</p> : null}
        <p>{t('time')}</p>
      </div>
      <Button asChild variant="outline" className="mt-4">
        <a href={adLink}>{t('again')}</a>
      </Button>
    </div>
  );
}

function Receipt({ order }: { order: ShopOrder }) {
  const t = useTranslations('shop.thanks');
  const tb = useTranslations('shop.bag');
  const format = useFormat();
  const { shop } = useStorefront();
  const text = useProductText();
  return (
    <section className="rounded-2xl border bg-card p-5" aria-label={t('receipt')}>
      <h2 className={cn(styles.display, 'text-xl leading-7')}>{t('receipt')}</h2>
      <ul className="mt-3 divide-y">
        {order.lines.map((line) => {
          const product = shop.data?.products.find((item) => item.key === line.product);
          return (
            <li key={line.product} className="flex items-center gap-3 py-2.5">
              <ProductPicture
                product={line.product}
                tone={product?.tone ?? '#8a5a2b'}
                className="h-14 w-12 shrink-0 rounded-md"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm leading-5 font-medium">
                  {product ? text(product).name : line.product}
                </span>
                <span className="block text-xs text-muted-foreground tabular">
                  {t('each', {
                    count: format.number(line.quantity),
                    price: format.money(line.price),
                  })}
                </span>
              </span>
              <span className="text-sm font-semibold tabular">
                {format.money(line.price * line.quantity)}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-1 flex items-baseline justify-between border-t pt-3">
        <span className="text-sm text-muted-foreground">{tb('total')}</span>
        <span className={cn(styles.display, 'text-xl tabular')}>{format.money(order.total)}</span>
      </p>
    </section>
  );
}

/** The other side of the counter. Signed-out visitors land on the demo login first. */
function Dashboard({ orderId }: { orderId: string }) {
  const t = useTranslations('shop.thanks');
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className={cn(styles.display, 'text-xl leading-7')}>{t('dashboardTitle')}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">
        {t('dashboardBody', { id: orderId })}
      </p>
      <Button asChild className="mt-4 w-full" data-action="dashboard">
        <Link href="/live">
          {t('dashboard')}
          <ArrowRightIcon className="rtl:rotate-180" aria-hidden />
        </Link>
      </Button>
    </section>
  );
}
