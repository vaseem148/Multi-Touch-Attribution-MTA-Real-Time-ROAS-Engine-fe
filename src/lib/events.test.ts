import { describe, expect, it } from 'vitest';
import { evidenceOf, gapsOf, honestShare, readEvent } from './events';

type Fields = Record<string, unknown>;
const event = (payload: Fields, result: Fields | null) => ({ payload, result });

describe('readEvent', () => {
  it('reads a visit', () => {
    const read = readEvent(
      event(
        { source: 'tiktok', campaign: 'tt_spark', landing: '/', engaged: true },
        { why: 'utm', channel: 'tiktok', campaign: 'tt_spark' },
      ),
    );
    expect(read).toMatchObject({
      channel: 'tiktok',
      campaign: 'tt_spark',
      why: 'utm',
      engaged: true,
      identifiers: [],
    });
  });

  it('reads an order with its amount and how the buyer was recognized', () => {
    const read = readEvent(
      event(
        { orderId: 'SS-1', grossMinor: 14_100, consent: false },
        { orderId: 'SS-1', order: 7, identifiers: ['email', 3] },
      ),
    );
    expect(read).toMatchObject({
      orderId: 'SS-1',
      order: 7,
      amount: 14_100,
      identifiers: ['email'],
      refused: true,
    });
  });

  it('survives fields of the wrong type', () => {
    const read = readEvent(
      event({ campaign: { $ne: 1 }, engaged: 'yes', grossMinor: '12' }, { why: 'magic' }),
    );
    expect(read).toMatchObject({ campaign: null, engaged: null, amount: null, why: null });
  });
});

describe('evidenceOf', () => {
  it('marks what decided, what was empty before it and what was not needed after it', () => {
    const steps = evidenceOf(
      event({ clickId: 'gclid', referrer: 'google.com' }, { why: 'click_id', channel: 'x' }),
    );
    expect(steps.map((step) => step.state)).toEqual([
      'empty',
      'empty',
      'decided',
      'unneeded',
      'unneeded',
    ]);
    expect(steps[2].found).toEqual(['gclid']);
    expect(steps[3].found).toEqual(['google.com']);
  });

  it('is empty for events that are not visits', () => {
    expect(evidenceOf(event({ orderId: '1' }, { order: 1 }))).toEqual([]);
  });
});

describe('gapsOf', () => {
  const hours = (visits: number[]) =>
    visits.map((count, index) => ({ hour: String(index), visits: count, orders: 1 }));

  it('finds stretches without visits and ignores the time before the first one', () => {
    expect(gapsOf(hours([0, 0, 0, 5, 0, 0, 0, 4, 0, 3]))).toEqual([{ from: 4, to: 7 }]);
  });

  it('does not judge the hour that is still running', () => {
    expect(gapsOf(hours([3, 0, 0]))).toEqual([]);
    expect(gapsOf(hours([3, 0, 0, 0]))).toEqual([{ from: 1, to: 3 }]);
  });

  it('finds several gaps', () => {
    expect(gapsOf(hours([1, 0, 0, 2, 2, 0, 0, 0, 1]))).toEqual([
      { from: 1, to: 3 },
      { from: 5, to: 8 },
    ]);
  });

  it('has nothing to say about a shop without visits', () => {
    expect(gapsOf(hours([0, 0, 0, 0]))).toEqual([]);
  });
});

describe('honestShare', () => {
  it('does not round up to 100% and never exceeds it', () => {
    expect(honestShare(0.9999)).toBe(0.999);
    expect(honestShare(1.0015)).toBe(1);
    expect(honestShare(0.8821)).toBe(0.882);
  });
});
