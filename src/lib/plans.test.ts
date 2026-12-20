import { describe, expect, it } from 'vitest';
import type { Plan, PlanRow, ResponseCurve, Simulation } from './api/types';
import {
  gainPerDay,
  limitsOf,
  livedKey,
  movedSpend,
  promiseOf,
  raceOf,
  revenueAt,
  scaleOf,
  verdictOf,
} from './plans';

const row = (channel: string, now: number, plan: number): PlanRow => ({
  channel,
  now,
  plan,
  change: plan / now - 1,
  revenueNow: 0,
  revenuePlan: 0,
  marginalPlan: 1,
  tested: false,
});

const SIMULATION: Simulation = {
  days: 28,
  revenueNow: 4000,
  revenuePlan: 4500,
  spendNow: 1000,
  spendPlan: 1200,
  gain: 300,
  weeks: [
    { week: 1, now: 1000, plan: 1200 },
    { week: 2, now: 1000, plan: 1100 },
    { week: 3, now: 1000, plan: 1100 },
    { week: 4, now: 1000, plan: 1100 },
  ],
};

describe('movedSpend', () => {
  it('counts money once when it only changes its place', () => {
    expect(movedSpend([row('a', 100, 50), row('b', 100, 150)])).toBe(50);
  });

  it('counts new money too', () => {
    expect(movedSpend([row('a', 100, 180), row('b', 100, 90)])).toBe(80);
  });
});

describe('raceOf', () => {
  it('starts level, subtracts the extra spend and ends at the gain of the simulation', () => {
    const race = raceOf(SIMULATION);
    expect(race).toEqual([0, 150, 200, 250, 300]);
    expect(race.at(-1)).toBe(SIMULATION.gain);
    expect(gainPerDay(SIMULATION)).toBeCloseTo(10.71, 2);
  });

  it('runs next to the promise', () => {
    expect(promiseOf(10, 28, 4)).toEqual([0, 70, 140, 210, 280]);
  });
});

describe('limitsOf', () => {
  it('sends only changed channels, in money', () => {
    const now = { tiktok: 1000, email: 10 };
    expect(limitsOf(now, { tiktok: { low: 0.5, high: 1.8 }, email: { low: 1, high: 1 } })).toEqual({
      email: { low: 10, high: 10 },
    });
  });

  it('never sends an upper limit below the lower one, or a channel without a budget', () => {
    expect(limitsOf({ a: 100 }, { a: { low: 1.2, high: 1 }, b: { low: 0, high: 1 } })).toEqual({
      a: { low: 120, high: 120 },
    });
  });
});

describe('verdictOf', () => {
  it('turns the chance of a better plan into one of three words', () => {
    expect([0.92, 0.8, 0.79, 0.5, 0.49].map(verdictOf)).toEqual([
      'likely',
      'likely',
      'open',
      'open',
      'unlikely',
    ]);
  });
});

describe('livedKey', () => {
  const plan = (rows: PlanRow[]) => ({ rows }) as Plan;

  it('changes with the budgets and with the day, not with the promise', () => {
    const key = livedKey(plan([row('a', 100, 50), row('b', 100, 150)]), '2026-12-01');
    expect(livedKey(plan([row('a', 90, 50), row('b', 100, 150)]), '2026-12-01')).toBe(key);
    expect(livedKey(plan([row('a', 100, 51), row('b', 100, 150)]), '2026-12-01')).not.toBe(key);
    expect(livedKey(plan([row('a', 100, 50), row('b', 100, 150)]), '2026-12-02')).not.toBe(key);
  });
});

describe('response curves', () => {
  const points = [
    { spend: 0, revenue: 0 },
    { spend: 100, revenue: 400 },
    { spend: 200, revenue: 600 },
  ];

  it('reads the revenue between two points and stays inside the range', () => {
    expect(revenueAt(points, 50)).toBe(200);
    expect(revenueAt(points, 100)).toBe(400);
    expect(revenueAt(points, 175)).toBe(550);
    expect(revenueAt(points, 500)).toBe(600);
    expect(revenueAt([], 10)).toBe(0);
  });

  it('puts all curves on one scale', () => {
    const curve = (factor: number) =>
      ({
        points: points.map(({ spend, revenue }) => ({ spend, revenue: revenue * factor })),
      }) as ResponseCurve;
    expect(scaleOf([curve(1), curve(3)])).toEqual({ spend: 200, revenue: 1800 });
    expect(scaleOf([])).toEqual({ spend: 1, revenue: 1 });
  });
});
