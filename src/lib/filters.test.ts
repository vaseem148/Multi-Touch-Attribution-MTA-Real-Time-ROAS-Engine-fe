import { describe, expect, it } from 'vitest';
import { daysBetween, periodIn, periodQuery, resolveFilters, withFilters } from './filters';

const url = (query: string) => new URLSearchParams(query);

describe('periodIn', () => {
  it('reads a number of days or two dates', () => {
    expect(periodIn(url('days=7'))).toEqual({ days: 7 });
    expect(periodIn(url('from=2026-11-01&to=2026-11-30'))).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
    });
  });

  it('ignores what the API would refuse', () => {
    for (const query of ['', 'days=0', 'days=4.5', 'days=401', 'days=x', 'from=2026-11-01']) {
      expect(periodIn(url(query)), query).toBeNull();
    }
    expect(periodIn(url('from=2026-11-30&to=2026-11-01'))).toBeNull();
    expect(periodIn(url('from=2024-01-01&to=2026-01-01'))).toBeNull();
    expect(periodIn(url('from=2026-13-01&to=2026-13-02'))).toBeNull();
  });
});

describe('resolveFilters', () => {
  it('prefers the URL, then the remembered choice, then the shop', () => {
    expect(resolveFilters(url(''), null, 'calibrated')).toEqual({
      period: { days: 28 },
      model: 'calibrated',
    });
    expect(resolveFilters(url('days=90'), 'days=7&model=linear', 'calibrated')).toEqual({
      period: { days: 90 },
      model: 'linear',
    });
    expect(resolveFilters(url('model=nonsense'), null, 'shapley').model).toBe('shapley');
  });
});

describe('withFilters', () => {
  it('leaves defaults out of the link and other parameters alone', () => {
    const filters = { period: { days: 28 }, model: 'calibrated' } as const;
    expect(withFilters(url('order=5&days=7'), filters, 'calibrated').toString()).toBe('order=5');
  });

  it('round-trips a custom period', () => {
    const filters = {
      period: { from: '2026-11-01', to: '2026-11-30' },
      model: 'markov',
    } as const;
    const written = withFilters(url('days=7'), filters, 'calibrated');
    expect(resolveFilters(written, null, 'calibrated')).toEqual(filters);
    expect(periodQuery(filters.period)).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(daysBetween('2026-11-01', '2026-11-30')).toBe(30);
  });
});
