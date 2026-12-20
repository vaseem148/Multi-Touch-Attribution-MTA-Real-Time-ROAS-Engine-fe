import { describe, expect, it } from 'vitest';
import { creditOf, type CreditStep, factorsOf, modelsOf, slices } from './credit';

const step = (channel: string, credit: CreditStep['credit']): CreditStep => ({
  key: channel,
  at: '2026-08-09T14:05:56Z',
  channel,
  campaign: null,
  credit,
});

// A real order of the demo data: AED 230, four visits.
const ORDER = [
  step('tiktok', { last_touch: 0, shapley: 1.77, calibrated: 22.509 }),
  step('google_generic', { last_touch: 0, shapley: 58.31, calibrated: 58.31 }),
  step('organic_search', { last_touch: 0, shapley: 60.93, calibrated: 60.93 }),
  step('google_brand', { last_touch: 230, shapley: 108.99, calibrated: 32.735 }),
];

describe('creditOf', () => {
  it('gives the whole order away with a click model', () => {
    expect(creditOf(ORDER, 'last_touch', 230)).toEqual({
      values: [0, 0, 0, 230],
      rest: 0,
      over: 0,
    });
    expect(creditOf(ORDER, 'shapley', 230).rest).toBe(0);
  });

  it('keeps what would have been bought anyway after calibration', () => {
    const view = creditOf(ORDER, 'calibrated', 230);
    expect(view.rest).toBeCloseTo(55.52, 2);
    expect(view.over).toBe(0);
  });

  it('reports credit beyond the order when an experiment raised a channel', () => {
    const view = creditOf([step('tiktok', { calibrated: 3815 })], 'calibrated', 300);
    expect(view).toEqual({ values: [3815], rest: 0, over: 3515 });
  });

  it('treats a model that is missing as no credit', () => {
    expect(creditOf(ORDER, 'markov', 230).rest).toBe(230);
    expect(modelsOf(ORDER)).toEqual(['last_touch', 'shapley', 'calibrated']);
  });
});

describe('factorsOf', () => {
  it('shows only what experiments changed', () => {
    const [tiktok, generic, , brand] = factorsOf(ORDER);
    expect(tiktok).toBeCloseTo(12.7, 1);
    expect(generic).toBeNull();
    expect(brand).toBeCloseTo(0.3, 2);
  });

  it('has no factor for a visit without credit', () => {
    expect(factorsOf([step('direct', { shapley: 0, calibrated: 0 })])).toEqual([null]);
  });
});

describe('slices', () => {
  it('fills the block in order', () => {
    expect(slices([50, 0, 150], 200, 100)).toEqual([
      { top: 0, bottom: 25 },
      { top: 25, bottom: 25 },
      { top: 25, bottom: 100 },
    ]);
  });

  it('leaves room for what nobody gets and never overflows', () => {
    expect(slices([50], 200, 100)).toEqual([{ top: 0, bottom: 25 }]);
    expect(slices([300, 100], 200, 100).at(-1)?.bottom).toBe(100);
  });
});
