'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { createContext, use } from 'react';
import type { Product, Shop } from '@/lib/api/types';
import { cn } from '@/lib/utils';
import type { BagLine } from './bag';
import { shopFonts } from './fonts';
import styles from './shop.module.css';
import type { Consent } from './tracker';

/** Colours and fonts of the shop. Sheets and dialogs leave the page in the DOM, so they need it too. */
export const shopLook = cn('storefront', styles.shop, shopFonts);

interface ShopContextValue {
  shop: UseQueryResult<Shop>;
  lines: BagLine[];
  /** Adds (or with a negative number takes away) one product. */
  change(product: string, by: number): void;
  empty(): void;
  openBag(): void;
  consent: Consent;
  choose(choice: 'yes' | 'no'): void;
  /** The tracker could not be loaded: blocked by the browser, or no connection. */
  blocked: boolean;
}

export const ShopContext = createContext<ShopContextValue | null>(null);

export function useStorefront(): ShopContextValue {
  const context = use(ShopContext);
  if (!context) throw new Error('useStorefront must be used inside <ShopShell>');
  return context;
}

/** Name and description of a product in the language of the page. */
export function useProductText() {
  const arabic = useLocale() === 'ar';
  return (product: Product) =>
    arabic
      ? { name: product.nameAr, about: product.aboutAr }
      : { name: product.nameEn, about: product.aboutEn };
}
