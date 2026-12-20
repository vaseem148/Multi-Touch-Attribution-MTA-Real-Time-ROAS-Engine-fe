'use client';

import { PlusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { ErrorState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Product } from '@/lib/api/types';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { AdsPanel } from './ads-panel';
import { Stepper } from './bag-sheet';
import { onGround, ProductArt, ProductPicture } from './product-art';
import styles from './shop.module.css';
import { useProductText, useStorefront } from './storefront';

export function ShopView() {
  return (
    <>
      <Hero />
      <AdsPanel />
      <Products />
    </>
  );
}

const GROUND = 330;
/** The six products as a still life, from start to end. */
const SHELF = [
  { product: 'rose-mist', tone: '#be185d', x: 24, width: 196 },
  { product: 'sidr-soap', tone: '#ca8a04', x: 196, width: 168 },
  { product: 'bakhoor-set', tone: '#7c2d12', x: 356, width: 258 },
  { product: 'sea-salt-scrub', tone: '#0e7490', x: 590, width: 178 },
  { product: 'oud-candle', tone: '#b45309', x: 742, width: 178 },
  { product: 'majlis-diffuser', tone: '#166534', x: 888, width: 222 },
];

function Hero() {
  const t = useTranslations('shop.hero');
  return (
    <section className={cn(styles.wall, 'relative isolate overflow-hidden')}>
      <Sunlight />
      <div className="relative mx-auto grid max-w-6xl grid-cols-1 gap-x-4 px-4 sm:px-6 lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)]">
        <div className="relative z-10 self-center pt-10 pb-6 lg:pt-14 lg:pb-12">
          <h1
            className={cn(
              styles.display,
              'text-4xl leading-[1.12] text-balance text-(--wall-ink) sm:text-[2.75rem] rtl:leading-[1.35]',
            )}
          >
            {t('title')}
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-pretty text-(--wall-ink-soft)">
            {t('body')}
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button asChild size="lg">
              <a href="#ads">{t('ads')}</a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="ghost"
              className="border border-(--wall-ink)/30 text-(--wall-ink) hover:bg-(--wall-ink)/10 hover:text-(--wall-ink)"
            >
              <a href="#products">{t('products')}</a>
            </Button>
          </div>
        </div>
        <div className="relative z-10 -mb-2 flex justify-center self-end xl:-me-20">
          <svg
            viewBox={`0 0 1120 ${GROUND + 8}`}
            className="w-[42rem] shrink-0 sm:w-full sm:shrink rtl:-scale-x-100"
            aria-hidden
          >
            {SHELF.map(({ product, tone, x, width }) => (
              <ProductArt
                key={product}
                product={product}
                tone={tone}
                {...onGround(x, width, GROUND)}
              />
            ))}
          </svg>
        </div>
      </div>
      <div className={cn(styles.ledge, 'h-9 sm:h-12')} />
    </section>
  );
}

const TILE = 76;
const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;
/**
 * The oldest pattern of carved screens: eight-pointed stars with crosses between them. `size` leaves
 * room for the wood around a hole. Rounded, so server and browser write the same text.
 */
const starPoints = (size: number) =>
  Array.from({ length: 16 }, (_, index) => {
    const radius = (TILE / 2) * size * (index % 2 ? 0.7654 : 1);
    const angle = (index * Math.PI) / 8;
    return point(TILE / 2 + radius * Math.sin(angle), TILE / 2 - radius * Math.cos(angle));
  }).join(' ');
const crossPoints = (size: number, cx: number, cy: number) => {
  const far = (TILE / 2) * size;
  const near = far * 0.293;
  const bend = far * 0.707;
  const arm = [
    [0, -far],
    [near, -bend],
    [near, -near],
    [bend, -near],
  ];
  // The same arm four times, each a quarter turn further.
  return [0, 1, 2, 3]
    .flatMap((turn) =>
      arm.map(([x, y]) => {
        const [tx, ty] = [
          [x, y],
          [-y, x],
          [-x, -y],
          [y, -x],
        ][turn];
        return point(cx + tx, cy + ty);
      }),
    )
    .join(' ');
};
const CORNERS = [
  [0, 0],
  [TILE, 0],
  [0, TILE],
  [TILE, TILE],
];

/** Light that falls through a carved window onto the wall. */
function Sunlight() {
  const id = useId().replace(/\W/g, '');
  return (
    <svg
      className="absolute inset-0 size-full rtl:-scale-x-100"
      viewBox="0 0 1440 520"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      style={{ opacity: 'var(--sun-strength)' }}
    >
      <defs>
        <pattern id={`${id}screen`} width={TILE} height={TILE} patternUnits="userSpaceOnUse">
          <polygon points={starPoints(0.9)} style={{ fill: 'var(--sun)' }} />
          {CORNERS.map(([x, y]) => (
            <polygon
              key={`${x}-${y}`}
              points={crossPoints(0.84, x, y)}
              style={{ fill: 'var(--sun)' }}
            />
          ))}
        </pattern>
        <filter id={`${id}soft`} x="0" y="0" width="100%" height="100%">
          <feGaussianBlur stdDeviation="1.1" />
        </filter>
        <linearGradient id={`${id}fall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".2" />
          <stop offset=".5" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity=".5" />
        </linearGradient>
        <mask id={`${id}window`}>
          <rect x="694" y="8" width="228" height="494" fill={`url(#${id}fall)`} />
          <rect x="950" y="8" width="228" height="494" fill={`url(#${id}fall)`} />
        </mask>
      </defs>
      <g transform="translate(330 0) skewX(-17)" filter={`url(#${id}soft)`}>
        <g mask={`url(#${id}window)`}>
          <rect
            x="690"
            y="0"
            width="500"
            height="510"
            style={{ fill: 'var(--sun)' }}
            opacity=".16"
          />
          <rect x="690" y="0" width="500" height="510" fill={`url(#${id}screen)`} />
        </g>
      </g>
    </svg>
  );
}

function Products() {
  const t = useTranslations('shop.products');
  const { shop } = useStorefront();
  return (
    <section
      id="products"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16"
      aria-labelledby="products-title"
    >
      <h2 id="products-title" className={cn(styles.display, 'text-3xl leading-10')}>
        {t('title')}
      </h2>
      {shop.data ? (
        <ul className="mt-6 grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
          {shop.data.products.map((product) => (
            <ProductCard key={product.key} product={product} />
          ))}
        </ul>
      ) : shop.isError ? (
        <ErrorState className="mt-6" error={shop.error} onRetry={() => void shop.refetch()} />
      ) : (
        <div
          className="mt-6 grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-6 lg:grid-cols-3"
          aria-busy="true"
        >
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="aspect-[4/5] rounded-2xl" />
          ))}
        </div>
      )}
    </section>
  );
}

function ProductCard({ product }: { product: Product }) {
  const t = useTranslations('shop.products');
  const format = useFormat();
  const { lines, change, openBag } = useStorefront();
  const { name, about } = useProductText()(product);
  const line = lines.find((item) => item.product.key === product.key);
  return (
    <li className="group flex min-w-0 flex-col" data-product={product.key}>
      <div className="overflow-hidden rounded-2xl">
        <ProductPicture
          product={product.key}
          tone={product.tone}
          className="aspect-[16/17] w-full transition-transform duration-700 ease-out group-hover:scale-[1.035]"
        />
      </div>
      <div className="mt-3.5 flex flex-1 flex-col">
        <h3 className={cn(styles.display, 'text-lg leading-6 sm:text-[1.375rem] sm:leading-8')}>
          {name}
        </h3>
        <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground sm:text-sm">{about}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-3">
          <span className="text-base font-semibold tabular">{format.money(product.price)}</span>
          {line ? (
            <Stepper line={line} />
          ) : (
            <Button
              className="rounded-full max-sm:w-full"
              data-action="add"
              aria-label={t('addNamed', { name })}
              onClick={() => {
                change(product.key, 1);
                openBag();
              }}
            >
              <PlusIcon aria-hidden />
              {t('add')}
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
