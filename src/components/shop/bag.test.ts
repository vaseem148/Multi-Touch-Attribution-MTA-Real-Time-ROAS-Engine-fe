import { describe, expect, it } from 'vitest';
import type { Product } from '@/lib/api/types';
import { bagCount, bagLines, bagTotal, changeBag, parseBag } from './bag';

const product = (key: string, price: number): Product => ({
  key,
  price,
  nameEn: key,
  nameAr: key,
  aboutEn: '',
  aboutAr: '',
  tone: '#b45309',
});
const products = [product('candle', 149), product('soap', 65)];

describe('bag', () => {
  it('reads only quantities that can be ordered', () => {
    expect(parseBag(null)).toEqual({});
    expect(parseBag('oops')).toEqual({});
    expect(parseBag('[1]')).toEqual({});
    expect(parseBag('{"candle":2,"soap":0,"mist":9,"set":"1"}')).toEqual({ candle: 2 });
  });

  it('adds up to five and removes the last one', () => {
    let bag = changeBag({}, 'candle', 1);
    expect(bag).toEqual({ candle: 1 });
    for (let index = 0; index < 9; index += 1) bag = changeBag(bag, 'candle', 1);
    expect(bag).toEqual({ candle: 5 });
    expect(changeBag({ candle: 1, soap: 2 }, 'candle', -1)).toEqual({ soap: 2 });
  });

  it('counts and prices the lines, without products that are gone', () => {
    const lines = bagLines({ soap: 2, candle: 1, old: 3 }, products);
    expect(lines.map((line) => line.product.key)).toEqual(['candle', 'soap']);
    expect(bagCount(lines)).toBe(3);
    expect(bagTotal(lines)).toBe(279);
  });
});
