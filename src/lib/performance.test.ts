import { describe, expect, it } from 'vitest';
import type { PerformanceRow } from './api/types';
import { groupsOf, roasTicks, sortRows, totalOf, widestGap } from './performance';

const NOTHING = {
  spend: 0,
  revenue: 0,
  orders: 0,
  newOrders: 0,
  roas: null,
  costPerOrder: null,
  costPerNewOrder: null,
};

const row = (channel: string, change: Partial<PerformanceRow> = {}): PerformanceRow => ({
  ...NOTHING,
  channel,
  campaignId: null,
  campaign: null,
  impressions: 0,
  clicks: 0,
  visits: 0,
  clickPrice: null,
  conversionRate: null,
  platformOrders: 0,
  platformRevenue: 0,
  platformRoas: null,
  previous: NOTHING,
  dailySpend: [],
  dailyRevenue: [],
  ...change,
});

const brand = row('google_brand', {
  spend: 100,
  revenue: 200,
  roas: 2,
  orders: 2,
  platformRevenue: 1_400,
  platformRoas: 14,
  dailySpend: [40, 60],
  dailyRevenue: [0, 200],
});
const tiktok = row('tiktok', {
  spend: 300,
  revenue: 900,
  roas: 3,
  orders: 4,
  platformRevenue: 1_500,
  platformRoas: 5,
  dailySpend: [100, 200],
  dailyRevenue: [400, 500],
});
const creators = row('influencers', { spend: 100, revenue: 50, roas: 0.5, orders: 1 });
const search = row('organic_search', { revenue: 500, orders: 5 });

describe('totalOf', () => {
  it('makes ratios from sums, not from other ratios', () => {
    const total = totalOf([brand, tiktok, creators]);
    expect(total.spend).toBe(500);
    expect(total.roas).toBeCloseTo(1_150 / 500);
    expect(total.platformRoas).toBeCloseTo(2_900 / 500);
    expect(total.costPerOrder).toBeCloseTo(500 / 7);
  });

  it('adds the days up, also when a row has none', () => {
    expect(totalOf([brand, tiktok, creators]).dailyRevenue).toEqual([400, 700]);
    expect(totalOf([]).dailySpend).toEqual([]);
  });

  it('has no ROAS without spend', () => {
    expect(totalOf([search]).roas).toBeNull();
    expect(totalOf([search]).costPerOrder).toBeNull();
  });
});

describe('sortRows', () => {
  const rows = [search, brand, tiktok, creators];
  const names = (sorted: PerformanceRow[]) => sorted.map((item) => item.channel);
  const nameOf = (item: PerformanceRow) => item.channel;

  it('keeps rows without a value at the end in both directions', () => {
    expect(names(sortRows(rows, { key: 'roas', down: true }, nameOf))).toEqual([
      'tiktok',
      'google_brand',
      'influencers',
      'organic_search',
    ]);
    expect(names(sortRows(rows, { key: 'roas', down: false }, nameOf))).toEqual([
      'influencers',
      'google_brand',
      'tiktok',
      'organic_search',
    ]);
  });

  it('sorts by name, and puts the larger revenue first among equals', () => {
    expect(names(sortRows(rows, { key: 'name', down: false }, nameOf))[0]).toBe('google_brand');
    expect(names(sortRows(rows, { key: 'clicks', down: true }, nameOf))[0]).toBe('tiktok');
  });
});

describe('groupsOf', () => {
  it('separates ads, own messages and the rest, and takes the correction out', () => {
    const baseline = row('baseline', { revenue: -70 });
    const groups = groupsOf([search, brand, row('email'), row('unattributed'), baseline]);
    expect(groups.paid).toEqual([brand]);
    expect(groups.owned.map((item) => item.channel)).toEqual(['email']);
    expect(groups.free.map((item) => item.channel)).toEqual(['organic_search', 'unattributed']);
    expect(groups.moved).toBe(baseline);
    expect(groupsOf([row('baseline', { revenue: 0.004 })]).moved).toBeNull();
  });
});

describe('the axis and the widest gap', () => {
  it('starts at zero and contains the target and ordinary claims', () => {
    const ticks = roasTicks([brand, tiktok], 2.5);
    expect(ticks[0]).toBe(0);
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(14);
    expect(roasTicks([], 2.5).at(-1)).toBeGreaterThanOrEqual(2.5);
  });

  it('does not let one outlier stretch the axis', () => {
    const odd = row('email', { spend: 1, revenue: 160, roas: 160 });
    expect(roasTicks([brand, odd], 2.5).at(-1)).toBeLessThanOrEqual(20);
  });

  it('measures the gap in money', () => {
    expect(widestGap([tiktok, brand, creators])).toBe(brand);
    expect(widestGap([creators, search])).toBeNull();
  });
});
