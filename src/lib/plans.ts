// Comparing budget plans: what a plan promises, and what it earns when it is lived through.
import type { Limit, Plan, PlanRow, ResponseCurve, Simulation } from './api/types';

/** Money that changes its place, counted once: what is taken away equals what is added elsewhere. */
export function movedSpend(rows: readonly PlanRow[]): number {
  const up = rows.reduce((sum, row) => sum + Math.max(0, row.plan - row.now), 0);
  const down = rows.reduce((sum, row) => sum + Math.max(0, row.now - row.plan), 0);
  return Math.max(up, down);
}

export const planSpend = (plan: Plan): Record<string, number> =>
  Object.fromEntries(plan.rows.map((row) => [row.channel, row.plan]));

/**
 * The race after a simulation: money ahead of today's budgets at the end of each week, after the
 * difference in spend. Budgets are the same every day, so that difference grows evenly.
 */
export function raceOf(simulation: Simulation): number[] {
  const extra = (simulation.spendPlan - simulation.spendNow) / Math.max(1, simulation.weeks.length);
  let ahead = 0;
  return [0, ...simulation.weeks.map((week) => (ahead += week.plan - week.now - extra))];
}

/** The straight line that the plan promised, with one point per week like the race. */
export const promiseOf = (gainPerDay: number, days: number, weeks: number): number[] =>
  Array.from({ length: weeks + 1 }, (_, week) => (gainPerDay * days * week) / Math.max(1, weeks));

export const gainPerDay = (simulation: Simulation): number =>
  simulation.gain / Math.max(1, simulation.days);

/** The API's usual room for a channel: half of today's budget, up to 80% more. */
export const DEFAULT_LOW = 0.5;
export const DEFAULT_HIGH = 1.8;

export interface Bounds {
  /** Share of today's budget, for example 0.5 to 1.8. */
  low: number;
  high: number;
}

/** Limits for the API, in money per day, only for channels whose room was changed. */
export function limitsOf(
  now: Readonly<Record<string, number>>,
  bounds: Readonly<Record<string, Bounds>>,
): Record<string, Limit> {
  const out: Record<string, Limit> = {};
  for (const [channel, { low, high }] of Object.entries(bounds)) {
    const today = now[channel];
    if (today === undefined || (low === DEFAULT_LOW && high === DEFAULT_HIGH)) continue;
    out[channel] = {
      low: Math.round(today * low * 100) / 100,
      high: Math.round(today * Math.max(low, high) * 100) / 100,
    };
  }
  return out;
}

/** In words: at 4 in 5 a plan is probably better, below even odds it is probably worse. */
export const verdictOf = (chance: number): 'likely' | 'open' | 'unlikely' =>
  chance >= 0.8 ? 'likely' : chance >= 0.5 ? 'open' : 'unlikely';

/** Names a lived-through plan: its exact budgets and the last day before it started. */
export const livedKey = (plan: Plan, day: string): string =>
  [day, ...plan.rows.map((row) => `${row.channel}=${row.plan}`)].join('|');

export interface CurveScale {
  spend: number;
  revenue: number;
}

/** One scale for all curves, so that their steepness can be compared. */
export const scaleOf = (curves: readonly ResponseCurve[]): CurveScale => ({
  spend: Math.max(1, ...curves.flatMap((curve) => curve.points.map((point) => point.spend))),
  revenue: Math.max(1, ...curves.flatMap((curve) => curve.points.map((point) => point.revenue))),
});

/** The revenue that a curve expects for any spend inside its range, between its points. */
export function revenueAt(points: ResponseCurve['points'], spend: number): number {
  const after = points.findIndex((point) => point.spend >= spend);
  if (after === -1) return points.at(-1)?.revenue ?? 0;
  if (after === 0) return points[0].revenue;
  const [from, to] = [points[after - 1], points[after]];
  const share = (spend - from.spend) / (to.spend - from.spend || 1);
  return from.revenue + share * (to.revenue - from.revenue);
}
