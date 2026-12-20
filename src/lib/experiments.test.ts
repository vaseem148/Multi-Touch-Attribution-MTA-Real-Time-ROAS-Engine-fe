import { describe, expect, it } from 'vitest';
import type { Experiment, ExperimentResult } from './api/types';
import {
  addDays,
  addedUp,
  blockedBy,
  daysFrom,
  plannedWeeks,
  pointsOf,
  progressOf,
  readingOf,
} from './experiments';

const test = (change: Partial<Experiment>) =>
  ({ status: 'running', startDay: null, endDay: null, design: {}, ...change }) as Experiment;
const result = (change: Partial<ExperimentResult>) =>
  ({
    verdict: 'effect',
    attributedRoas: 0.2,
    platformRoas: 3.9,
    iroasLow: 1.2,
    platformRuledOut: false,
    modelRuledOut: true,
    ...change,
  }) as ExperimentResult;

describe('days', () => {
  it('crosses months and years', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-12-30', -30)).toBe('2026-11-30');
    expect(daysFrom('2026-11-30', '2026-12-28')).toBe(28);
  });
});

describe('progressOf', () => {
  const running = test({ startDay: '2026-11-30', endDay: '2026-12-28' });
  it('counts whole days without ads, inside the planned length', () => {
    expect(progressOf(running, '2026-12-21')).toEqual({ done: 21, total: 28 });
    expect(progressOf(running, '2026-11-01')).toEqual({ done: 0, total: 28 });
    expect(progressOf(running, '2027-02-01')).toEqual({ done: 28, total: 28 });
    expect(progressOf(test({}), '2026-12-21')).toBeNull();
  });
});

describe('blockedBy', () => {
  it('waits a week after another test and ignores drafts', () => {
    const tests = [
      test({ status: 'draft', endDay: null }),
      test({ status: 'done', endDay: '2026-11-09' }),
      test({ status: 'running', endDay: '2026-12-28' }),
    ];
    expect(blockedBy(tests, '2026-12-21')?.from).toBe('2027-01-04');
    // Started on 3 January, the first day without ads is 4 January: exactly a week later.
    expect(blockedBy(tests, '2027-01-03')).toBeNull();
    expect(blockedBy(tests, '2027-01-02')?.test.endDay).toBe('2026-12-28');
    expect(blockedBy([], '2026-12-21')).toBeNull();
  });
});

describe('series', () => {
  const series = {
    days: ['2026-10-01', '2026-10-02', '2026-10-09', '2026-10-10'],
    actual: [10, 20, 30, 40],
    expected: [12, 18, 35, 50],
  };
  it('has one empty place where days were left out', () => {
    expect(pointsOf(series).map((point) => point.day)).toEqual([
      '2026-10-01',
      '2026-10-02',
      null,
      '2026-10-09',
      '2026-10-10',
    ]);
  });
  it('adds up the difference from the first day without ads', () => {
    expect(addedUp(series, '2026-10-09')).toEqual([
      { day: '2026-10-09', value: -5 },
      { day: '2026-10-10', value: -15 },
    ]);
  });
});

describe('readingOf', () => {
  it('says whether the reports fit the measurement', () => {
    expect(readingOf(result({}))).toEqual({ effect: true, platform: 'in', model: 'low' });
    expect(readingOf(result({ attributedRoas: 9 })).model).toBe('high');
    expect(readingOf(result({ modelRuledOut: false })).model).toBe('in');
    expect(readingOf(result({ platformRuledOut: true })).platform).toBe('out');
    expect(readingOf(result({ platformRoas: null, attributedRoas: null }))).toMatchObject({
      platform: null,
      model: null,
    });
  });
});

describe('plannedWeeks', () => {
  it('reads the length from the plan of the draft', () => {
    expect(plannedWeeks(test({ design: { weeks: 2 } }))).toBe(2);
    expect(plannedWeeks(test({}))).toBe(4);
  });
});
