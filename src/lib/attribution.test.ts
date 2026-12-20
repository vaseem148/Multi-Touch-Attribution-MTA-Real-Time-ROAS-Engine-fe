import { describe, expect, it } from 'vitest';
import type { ModelsReport } from './api/types';
import {
  agreement,
  clickAgreement,
  marketingShares,
  matrixOf,
  REST,
  tracksOf,
} from './attribution';

describe('agreement', () => {
  it('is 1 for the same split and falls with every dirham in another place', () => {
    const a = { tiktok: 50, google_brand: 50 };
    expect(agreement(a, { tiktok: 500, google_brand: 500 })).toBeCloseTo(1);
    expect(agreement(a, { tiktok: 25, google_brand: 75 })).toBeCloseTo(0.75);
    expect(agreement(a, { email: 10 })).toBeCloseTo(0);
  });

  it('counts everything that is not marketing as one place', () => {
    expect(agreement({ direct: 10 }, { organic_search: 10 })).toBeCloseTo(1);
    expect(marketingShares({ direct: 75, tiktok: 25 }).at(-1)).toBeCloseTo(0.75);
    expect(marketingShares({}).at(-1)).toBe(1);
  });
});

const REPORT = {
  channels: ['tiktok', 'google_brand', 'direct'],
  revenue: {
    first_touch: { tiktok: 30, google_brand: 50, direct: 20 },
    last_touch: { tiktok: 10, google_brand: 70, direct: 20 },
    calibrated: { tiktok: 60, google_brand: 10, baseline: 30 },
  },
  truth: { tiktok: 65, google_brand: 0, baseline: 35 },
  platformRevenue: { tiktok: 120, google_brand: 0 },
} as unknown as ModelsReport;

describe('tracksOf', () => {
  it('has a row per marketing channel in the report, in catalog order', () => {
    const [brand, tiktok] = tracksOf(REPORT);
    expect(brand.channel).toBe('google_brand');
    expect(brand.claim).toBeNull();
    expect(brand.truth).toBe(0);
    expect(tiktok.clicks).toEqual([
      { model: 'first_touch', value: 30 },
      { model: 'last_touch', value: 10 },
    ]);
    expect(tiktok.calibrated).toBe(60);
    expect(tiktok.claim).toBe(120);
  });
});

describe('clickAgreement', () => {
  it('compares click models with each other only', () => {
    expect(clickAgreement(REPORT.revenue)).toBeCloseTo(0.8);
    expect(clickAgreement({})).toBeNull();
  });
});

describe('matrixOf', () => {
  it('measures the error of a model in shares of revenue, with everything else as one row', () => {
    const [brand, tiktok, rest] = matrixOf(REPORT);
    expect(brand.cells.last_touch).toEqual({ money: 70, share: 0.7, error: 0.7 });
    expect(tiktok.cells.last_touch?.error).toBeCloseTo(-0.55);
    expect(tiktok.cells.calibrated?.error).toBeCloseTo(-0.05);
    expect(rest.channel).toBe(REST);
    expect(rest.truth?.share).toBeCloseTo(0.35);
    expect(rest.cells.first_touch?.money).toBe(20);
  });

  it('has errors that add up to nothing, and half of them is what a model gets wrong', () => {
    const errors = matrixOf(REPORT).map((row) => row.cells.last_touch?.error ?? 0);
    expect(errors.reduce((all, value) => all + value, 0)).toBeCloseTo(0);
    const wrong = errors.reduce((all, value) => all + Math.abs(value), 0) / 2;
    expect(1 - wrong).toBeCloseTo(agreement(REPORT.revenue.last_touch ?? {}, REPORT.truth ?? {}));
  });

  it('knows no error without the truth and skips models without revenue', () => {
    const report = { ...REPORT, truth: null, revenue: { ...REPORT.revenue, markov: {} } };
    const [brand] = matrixOf(report);
    expect(brand.cells.last_touch?.error).toBeNull();
    expect(brand.cells.markov).toBeUndefined();
    expect(brand.truth).toBeNull();
  });
});
