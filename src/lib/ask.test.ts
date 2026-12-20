import { describe, expect, it } from 'vitest';
import type { Fact } from './api/types';
import { languageOf, linkOf, viewOf } from './ask';

const fact = (value: number | null, unit: Fact['unit'] = 'ratio'): Fact => ({
  label: 'x',
  value,
  previous: null,
  unit,
});

describe('languageOf', () => {
  it('answers in the language of the question', () => {
    expect(languageOf('How did TikTok do?')).toBe('en');
    expect(languageOf('كيف كان أداء TikTok؟')).toBe('ar');
  });
});

describe('viewOf', () => {
  it('compares values of one unit as bars', () => {
    const facts = [fact(4.5), fact(2.6)];
    expect(viewOf({ intent: 'ranking', facts })).toEqual({ kind: 'bars', bars: facts, tiles: [] });
  });

  it('puts one odd unit beside the bars', () => {
    const view = viewOf({
      intent: 'claims',
      facts: [fact(4_129, 'count'), fact(3_121, 'count'), fact(1_760, 'count'), fact(2.3)],
    });
    expect(view).toMatchObject({ kind: 'bars', tiles: [{ value: 2.3 }] });
  });

  it('shows totals as tiles, because money and counts share no scale', () => {
    const facts = [fact(9, 'money'), fact(3, 'count'), fact(4, 'money'), fact(2)];
    expect(viewOf({ intent: 'summary', facts })).toEqual({ kind: 'tiles', tiles: facts });
  });

  it('has its own views for causes and for budgets', () => {
    expect(viewOf({ intent: 'why_change', facts: [fact(-0.7)] })?.kind).toBe('swings');
    expect(viewOf({ intent: 'budget', facts: [fact(9, 'money')] })?.kind).toBe('moves');
  });

  it('draws nothing without numbers', () => {
    expect(viewOf({ intent: 'unknown', facts: [] })).toBeNull();
    expect(viewOf({ intent: 'ranking', facts: [fact(null)] })).toBeNull();
  });
});

describe('linkOf', () => {
  const period = { first: '2026-12-14', last: '2026-12-20' };

  it('opens the page with the days, the model and the channel of the answer', () => {
    expect(linkOf({ page: 'campaigns', period, model: 'shapley', channels: ['tiktok'] })).toBe(
      '/campaigns?days=7&model=shapley&channel=tiktok',
    );
  });

  it('names no channel when there are several, and has no link without a page', () => {
    expect(linkOf({ page: 'campaigns', period, model: 'shapley', channels: ['a', 'b'] })).toBe(
      '/campaigns?days=7&model=shapley',
    );
    expect(linkOf({ page: null, period, model: 'shapley', channels: [] })).toBeNull();
  });
});
