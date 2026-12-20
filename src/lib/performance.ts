// The campaigns table: groups, sums, order and scale. The API calculates every row; only the sum of
// several rows is made here, in the same way as the totals of the overview.
import type { PerformanceRow } from './api/types';
import { channelKind } from './channels';
import { niceTicks } from './charts/scale';

export const SORT_KEYS = [
  'name',
  'spend',
  'revenue',
  'roas',
  'platformRoas',
  'orders',
  'costPerOrder',
  'impressions',
  'clicks',
  'clickPrice',
  'visits',
  'conversionRate',
  'newOrders',
] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export interface Sort {
  key: SortKey;
  /** Largest first. */
  down: boolean;
}

const per = (part: number, whole: number) => (whole > 0 ? part / whole : null);

const addUp = (lists: readonly (readonly number[])[]): number[] =>
  Array.from({ length: Math.max(0, ...lists.map((list) => list.length)) }, (_, index) =>
    lists.reduce((sum, list) => sum + (list[index] ?? 0), 0),
  );

/** Several rows as one, such as all paid ads. Ratios are made from the sums, never averaged. */
export function totalOf(rows: readonly PerformanceRow[]): PerformanceRow {
  const sum = (read: (row: PerformanceRow) => number) =>
    rows.reduce((all, row) => all + read(row), 0);
  const numbers = (read: (row: PerformanceRow) => PerformanceRow['previous']) => {
    const spend = sum((row) => read(row).spend);
    const revenue = sum((row) => read(row).revenue);
    const orders = sum((row) => read(row).orders);
    const newOrders = sum((row) => read(row).newOrders);
    return {
      spend,
      revenue,
      orders,
      newOrders,
      roas: per(revenue, spend),
      costPerOrder: spend > 0 ? per(spend, orders) : null,
      costPerNewOrder: spend > 0 ? per(spend, newOrders) : null,
    };
  };
  const now = numbers((row) => row);
  const clicks = sum((row) => row.clicks);
  const visits = sum((row) => row.visits);
  const platformRevenue = sum((row) => row.platformRevenue);
  return {
    ...now,
    channel: '',
    campaignId: null,
    campaign: null,
    impressions: sum((row) => row.impressions),
    clicks,
    visits,
    clickPrice: now.spend > 0 ? per(now.spend, clicks) : null,
    conversionRate: per(now.orders, visits),
    platformOrders: sum((row) => row.platformOrders),
    platformRevenue,
    platformRoas: platformRevenue > 0 ? per(platformRevenue, now.spend) : null,
    previous: numbers((row) => row.previous),
    dailySpend: addUp(rows.map((row) => row.dailySpend)),
    dailyRevenue: addUp(rows.map((row) => row.dailyRevenue)),
  };
}

/** Rows in the chosen order. What has no value stays at the end, whichever way the rest is sorted. */
export function sortRows(
  rows: readonly PerformanceRow[],
  { key, down }: Sort,
  nameOf: (row: PerformanceRow) => string,
): PerformanceRow[] {
  const way = down ? -1 : 1;
  return [...rows].sort((a, b) => {
    if (key === 'name') return way * nameOf(a).localeCompare(nameOf(b));
    const [left, right] = [a[key], b[key]];
    if (left === null || right === null) return Number(left === null) - Number(right === null);
    return way * (left - right) || b.revenue - a.revenue;
  });
}

export interface Groups {
  paid: PerformanceRow[];
  owned: PerformanceRow[];
  /** Search, direct, other websites, and orders without a journey. */
  free: PerformanceRow[];
  /** What experiments moved between ads and the rest. Only the calibrated model has it. */
  moved: PerformanceRow | null;
}

export function groupsOf(rows: readonly PerformanceRow[]): Groups {
  const kind = (row: PerformanceRow) => channelKind(row.channel);
  return {
    paid: rows.filter((row) => kind(row) === 'paid'),
    owned: rows.filter((row) => kind(row) === 'owned'),
    free: rows.filter(
      (row) => !['paid', 'owned'].includes(kind(row)) && row.channel !== 'baseline',
    ),
    moved: rows.find((row) => row.channel === 'baseline' && Math.abs(row.revenue) >= 1) ?? null,
  };
}

/**
 * Ticks for the axis that all rows share. A tiny campaign can claim a ROAS of 80, which would press
 * every other mark to the edge, so the axis ends at about eight times the target; what is beyond it
 * is marked as such.
 */
export function roasTicks(rows: readonly PerformanceRow[], target: number): number[] {
  const values = rows.flatMap((row) => [row.roas ?? 0, row.platformRoas ?? 0]);
  return niceTicks(0, Math.min(Math.max(target * 1.2, 1, ...values), Math.max(target, 1) * 8), 3);
}

/** The row whose platform claims the most money beyond what is credited. */
export function widestGap(rows: readonly PerformanceRow[]): PerformanceRow | null {
  const gap = (row: PerformanceRow) =>
    row.platformRoas !== null && row.roas !== null ? row.platformRevenue - row.revenue : 0;
  return rows.reduce<PerformanceRow | null>(
    (most, row) => (gap(row) > (most ? gap(most) : 0) ? row : most),
    null,
  );
}
