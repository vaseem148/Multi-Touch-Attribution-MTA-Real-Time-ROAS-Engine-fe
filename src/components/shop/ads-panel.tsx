'use client';

import { CheckIcon, PlayIcon, SearchIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useSyncExternalStore } from 'react';
import { ChannelSign, useChannelName } from '@/components/channel';
import { getPathname } from '@/i18n/navigation';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { type Ad, adOf, ADS, channelOf } from './ads';
import { Emblem, ProductArt, ProductPicture, toneStyle } from './product-art';
import styles from './shop.module.css';
import { useProductText, useStorefront } from './storefront';
import { useVisits } from './tracker';

const TONES: Record<Ad['key'], string> = {
  tiktok: '#7c2d12',
  instagram: '#be185d',
  shopping: '#b45309',
  newsletter: '#0e7490',
  search: '#166534',
};

const never = () => () => {};
/** The link through which this page was opened. Empty on the server. */
const useArrival = () =>
  useSyncExternalStore(
    never,
    () => window.location.search,
    () => '',
  );

/**
 * What is behind the shop, in the look of Nisba: real campaign links that open the shop again, and
 * what has been recorded about this visitor so far.
 */
export function AdsPanel() {
  const t = useTranslations('shop.ads');
  const arrived = adOf(useArrival());
  return (
    <section
      id="ads"
      aria-labelledby="ads-title"
      className="dark scroll-mt-16 border-y bg-background bg-ink text-foreground"
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h2 id="ads-title" className="mt-1 text-2xl leading-8 font-semibold ltr:tracking-tight">
          {t('title')}
        </h2>
        <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-pretty text-muted-foreground">
          {t('body')}
        </p>
        <ul className="-mx-4 mt-6 scrollbar-none flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:px-0">
          {ADS.map((ad) => (
            <AdCard key={ad.key} ad={ad} here={arrived?.key === ad.key} />
          ))}
        </ul>
        <Visits />
      </div>
    </section>
  );
}

function AdCard({ ad, here }: { ad: Ad; here: boolean }) {
  const t = useTranslations('shop.ads');
  const locale = useLocale();
  const name = useChannelName()(ad.channel);
  const format = t(`${ad.key}.format`);
  return (
    <li className="w-52 shrink-0 snap-start lg:w-auto">
      {/* A plain link on purpose: a click on an ad loads the shop from the beginning. */}
      <a
        href={`${getPathname({ href: '/shop', locale })}?${ad.query}`}
        data-ad={ad.key}
        aria-current={here ? 'true' : undefined}
        aria-label={t('open', { channel: name, format })}
        className={cn(
          'group flex h-full flex-col overflow-hidden rounded-xl border panel transition-[border-color,translate] duration-200 outline-none hover:-translate-y-1 hover:border-input focus-visible:ring-2 focus-visible:ring-ring/70',
          here && 'border-money/60',
        )}
      >
        <span className="block h-44 overflow-hidden border-b" aria-hidden>
          <Creative ad={ad} />
        </span>
        <span className="flex flex-1 flex-col p-3">
          <span className="flex items-center gap-2 text-sm leading-5 font-semibold">
            <ChannelSign channel={ad.channel} />
            <span className="min-w-0 truncate">{name}</span>
          </span>
          <span className="mt-1 flex items-center gap-1 text-[13px] leading-5 text-muted-foreground">
            {here ? (
              <>
                <CheckIcon className="size-3.5 text-money-text" aria-hidden />
                <span className="font-medium text-money-text">{t('here')}</span>
              </>
            ) : (
              format
            )}
          </span>
          <span
            dir="ltr"
            className="mt-2 block border-t pt-2 text-start font-mono text-[10.5px] leading-4 break-all text-muted-foreground"
          >
            ?{ad.query}
          </span>
        </span>
      </a>
    </li>
  );
}

/** What each ad looks like, with nobody's logo. */
function Creative({ ad }: { ad: Ad }) {
  const t = useTranslations('shop');
  const tone = TONES[ad.key];
  const { shop } = useStorefront();
  const text = useProductText();
  const format = useFormat();
  const product = shop.data?.products.find((item) => item.key === ad.product);
  switch (ad.key) {
    case 'tiktok':
      return (
        <span className="relative block h-full">
          <ProductPicture
            product={ad.product}
            tone={tone}
            className="size-full scale-110 transition-transform duration-500 group-hover:scale-[1.18]"
          />
          <span className="absolute inset-0 bg-linear-to-t from-black/80 via-black/10 to-black/20" />
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid size-10 place-items-center rounded-full bg-white/90 text-black shadow-lg">
              <PlayIcon className="ms-0.5 size-4 fill-current" />
            </span>
          </span>
          <span className="absolute inset-x-3 bottom-2.5 text-white">
            <span className="block text-[13px] leading-4.5 font-semibold">
              {t('ads.tiktok.headline')}
            </span>
            <span className="mt-2 block h-0.5 rounded-full bg-white/35">
              <span className="block h-full w-2/5 rounded-full bg-white transition-[width] duration-700 group-hover:w-4/5" />
            </span>
          </span>
        </span>
      );
    case 'instagram':
      return (
        <span className="flex h-full flex-col bg-white text-[#1c1c1c]">
          <Sender tag={t('ads.sponsored')} name={t('brand')} />
          <ProductPicture product={ad.product} tone={tone} className="min-h-0 w-full flex-1" />
          <span className="block truncate px-2.5 py-2 text-[11px] leading-3.5 font-medium">
            {t('ads.instagram.headline')}
          </span>
        </span>
      );
    case 'shopping':
      return (
        <Result query={t('ads.shopping.query')}>
          <span className="flex items-center gap-2.5 rounded-md border border-[#dfe1e5] p-1.5">
            <ProductPicture
              product={ad.product}
              tone={tone}
              className="h-24 w-20 shrink-0 rounded-sm"
            />
            <span className="min-w-0 text-[11px] leading-4">
              <span className="block font-medium text-[#1a3fa8]">
                {product ? text(product).name : ''}
              </span>
              <span className="mt-1 block text-[13px] font-bold">
                {product ? format.money(product.price) : ''}
              </span>
              <span className="block truncate text-[#4d5156]">{t('brand')}</span>
            </span>
          </span>
        </Result>
      );
    case 'search':
      return (
        <Result query={t('ads.search.query')}>
          <span className="block text-[11px] leading-4">
            <span className="block font-bold">{t('ads.sponsored')}</span>
            <span className="mt-1 block truncate text-[#4d5156]" dir="ltr">
              sidra-salt.example/shop
            </span>
            <span className="mt-0.5 block text-[14px] leading-5 font-medium text-[#1a3fa8] group-hover:underline">
              {t('ads.search.headline')}
            </span>
            <span className="mt-0.5 block text-[#4d5156]">{t('ads.search.text')}</span>
          </span>
        </Result>
      );
    case 'newsletter':
      return (
        <span className="flex h-full flex-col bg-[#fffdf8] text-[#2b2118]">
          <Sender tag={t('ads.newsletter.format')} name={t('brand')} />
          <span
            className={cn(styles.toned, 'relative flex min-h-0 flex-1 overflow-hidden')}
            style={{ ...toneStyle(tone), background: 'var(--field)' }}
          >
            <span className="z-10 w-[58%] self-center ps-3 text-(--news-ink) [--news-ink:#f3fbfc]">
              <span className={cn(styles.display, 'block text-[15px] leading-5')}>
                {t('ads.newsletter.headline')}
              </span>
              <span className="mt-1 block text-[10.5px] leading-3.5 opacity-85">
                {t('ads.newsletter.text')}
              </span>
            </span>
            <ProductArt
              product={ad.product}
              tone={tone}
              className="absolute -end-5 bottom-0 w-30"
            />
          </span>
        </span>
      );
  }
}

const Sender = ({ name, tag }: { name: string; tag: string }) => (
  <span className="flex items-center gap-1.5 px-2.5 py-2">
    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#55663c] text-[#fbf5e6] [--emblem-vein:#55663c]">
      <Emblem className="size-3.5" />
    </span>
    <span className="min-w-0 text-[10px] leading-3">
      <span className="block truncate font-bold">{name}</span>
      <span className="block truncate opacity-70">{tag}</span>
    </span>
  </span>
);

const Result = ({ query, children }: { query: string; children: ReactNode }) => (
  <span className="block h-full bg-white p-2.5 text-[#1f1f1f]">
    <span className="mb-2.5 flex h-7 items-center gap-1.5 rounded-full border border-[#dfe1e5] px-2.5 text-[11px] shadow-[0_1px_3px_rgb(0_0_0/8%)]">
      <SearchIcon className="size-3 shrink-0 text-[#5f6368]" />
      <span className="truncate">{query}</span>
    </span>
    {children}
  </span>
);

/** The visitor's journey while it grows: a station per visit, and the order it may end with. */
function Visits() {
  const t = useTranslations('shop.visits');
  const { consent, blocked } = useStorefront();
  const name = useChannelName();
  const format = useFormat();
  const visits = useVisits();
  const known = consent === 'yes' ? visits : [];
  return (
    <div className="mt-8 rounded-xl border bg-card/70 px-4 py-4 sm:px-5" data-visits={known.length}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
        <h3 className="text-[15px] font-semibold">{t('title')}</h3>
        <p className="text-[13px] text-muted-foreground" aria-live="polite">
          {consent === null
            ? t('undecided')
            : consent === 'no'
              ? t('refused')
              : known.length
                ? t('count', { count: known.length })
                : blocked
                  ? t('blocked')
                  : t('loading')}
        </p>
      </div>
      <ol className="mt-4 flex scrollbar-thin items-start overflow-x-auto pb-1">
        {known.map((visit) => {
          const channel = channelOf(visit.search);
          return (
            <li key={visit.id} className="flex min-w-28 flex-1 animate-rise flex-col">
              <span className="flex items-center">
                <ChannelSign channel={channel ?? 'other'} size="lg" />
                <span className="h-px flex-1 bg-axis" />
              </span>
              <span className="mt-2 pe-3 text-[13px] leading-4 font-medium">
                {channel ? name(channel) : t('other')}
              </span>
              <span className="mt-0.5 text-xs leading-4 text-muted-foreground">
                {format.time(new Date(visit.at).toISOString())}
              </span>
            </li>
          );
        })}
        <li className="flex shrink-0 flex-col items-start">
          <span className="grid h-7 min-w-14 place-items-center rounded-md border border-dashed border-money/70 px-2.5 text-xs font-semibold text-money-text">
            {t('order')}
          </span>
        </li>
      </ol>
    </div>
  );
}
