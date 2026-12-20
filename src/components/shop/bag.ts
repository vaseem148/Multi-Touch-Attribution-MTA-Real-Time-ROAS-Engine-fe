import type { Product } from '@/lib/api/types';

/** Product -> quantity. The API takes at most five of one product. */
export type Bag = Readonly<Record<string, number>>;
export const MAX_OF_ONE = 5;

const allowed = (quantity: unknown): quantity is number =>
  Number.isInteger(quantity) && Number(quantity) >= 1 && Number(quantity) <= MAX_OF_ONE;

/** The bag in the browser's storage. What does not make sense is left out. */
export function parseBag(text: string | null): Bag {
  try {
    const value: unknown = JSON.parse(text ?? '{}');
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([, quantity]) => allowed(quantity)));
  } catch {
    return {};
  }
}

/** Adds or takes away; a product with nothing left is gone. */
export function changeBag(bag: Bag, product: string, by: number): Bag {
  const quantity = Math.min(MAX_OF_ONE, (bag[product] ?? 0) + by);
  const rest = Object.fromEntries(Object.entries(bag).filter(([key]) => key !== product));
  return quantity > 0 ? { ...rest, [product]: quantity } : rest;
}

export interface BagLine {
  product: Product;
  quantity: number;
}

/** The lines in the order of the shop. Products it no longer sells are dropped. */
export const bagLines = (bag: Bag, products: readonly Product[]): BagLine[] =>
  products.flatMap((product) => {
    const quantity = bag[product.key];
    return quantity ? [{ product, quantity }] : [];
  });

export const bagTotal = (lines: readonly BagLine[]) =>
  lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);

export const bagCount = (lines: readonly BagLine[]) =>
  lines.reduce((sum, line) => sum + line.quantity, 0);
