// Pure helpers for geo experiments: progress, which test blocks the next, and chart series.
import type { Experiment, ExperimentResult } from './api/types';

const DAY_MS = 86_400_000;

/** "2026-12-30" plus 3 is "2027-01-02". */
export const addDays = (day: string, days: number): string =>
  new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);

export const daysFrom = (first: string, then: string): number =>
  Math.round((Date.parse(then) - Date.parse(first)) / DAY_MS);

/** The missing ads are still felt this many days after a test, so no other test may start. */
export const COOLDOWN_DAYS = 7;
/** Fewer whole days than this give no result. */
export const LEAST_DAYS = 7;

export interface Progress {
  /** Whole days without ads that have passed. */
  done: number;
  total: number;
}

export function progressOf(test: Experiment, today: string): Progress | null {
  if (!test.startDay || !test.endDay) return null;
  const total = daysFrom(test.startDay, test.endDay);
  return { done: Math.min(total, Math.max(0, daysFrom(test.startDay, today))), total };
}

/** The test that makes a new one impossible tomorrow, and the first day on which it could start. */
export function blockedBy(
  tests: readonly Experiment[],
  today: string,
): { test: Experiment; from: string } | null {
  const tomorrow = addDays(today, 1);
  const blocking = tests
    .filter((test) => test.status !== 'draft' && test.endDay)
    .map((test) => ({ test, from: addDays(test.endDay ?? today, COOLDOWN_DAYS) }))
    .filter(({ from }) => from > tomorrow)
    .sort((a, b) => b.from.localeCompare(a.from));
  return blocking[0] ?? null;
}

export const plannedWeeks = (test: Experiment): number => {
  const { weeks } = test.design as { weeks?: unknown };
  return typeof weeks === 'number' ? weeks : 4;
};

export interface SeriesPoint {
  /** Null for a hole: days of another test are not in the comparison. */
  day: string | null;
  key: string;
  actual: number | null;
  expected: number | null;
}

/** The days of a result in order, with one empty place wherever days were left out. */
export function pointsOf(series: ExperimentResult['series']): SeriesPoint[] {
  return series.days.flatMap((day, index) => {
    const point = { day, key: day, actual: series.actual[index], expected: series.expected[index] };
    const before = series.days[index - 1];
    return before && daysFrom(before, day) > 1
      ? [{ day: null, key: `${before}+`, actual: null, expected: null }, point]
      : [point];
  });
}

/** Actual minus expected, added up from the first day without ads. */
export function addedUp(
  series: ExperimentResult['series'],
  startDay: string,
): { day: string; value: number }[] {
  let sum = 0;
  return series.days.flatMap((day, index) => {
    if (day < startDay) return [];
    sum += series.actual[index] - series.expected[index];
    return [{ day, value: sum }];
  });
}

/** What the test says about the two other sources. Null when a source has no number. */
export function readingOf(result: ExperimentResult) {
  const { attributedRoas: model, platformRoas: claim, iroasLow: low } = result;
  return {
    effect: result.verdict === 'effect',
    platform: claim === null ? null : result.platformRuledOut ? ('out' as const) : ('in' as const),
    model:
      model === null
        ? null
        : !result.modelRuledOut
          ? ('in' as const)
          : model < (low ?? 0)
            ? ('low' as const)
            : ('high' as const),
  };
}
