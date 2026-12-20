import { describe, expect, it } from 'vitest';
import type { ChannelRule } from '@/lib/api/types';
import { decidingRule, fromDraft, move, toDraft } from './rules';

const rule = (changes: Partial<ChannelRule>): ChannelRule => ({
  field: 'utm_source',
  op: 'equals',
  value: 'gulfdeals',
  channel: 'influencers',
  ...changes,
});
const seen = { source: 'gulfdeals', medium: 'social', campaign: 'Eid Sale', referrer: 'x.com' };
const url = 'https://shop.example/ar/Offers?utm_source=gulfdeals';

describe('decidingRule', () => {
  it('finds the first rule that fits, without regard to case', () => {
    const rules = [rule({ value: 'other' }), rule({ value: 'GulfDeals' }), rule({})];
    expect(decidingRule(rules, seen, url)).toBe(1);
  });

  it('compares the beginning and the middle of a text', () => {
    expect(decidingRule([rule({ op: 'starts', value: 'gulf' })], seen, url)).toBe(0);
    expect(decidingRule([rule({ op: 'starts', value: 'deals' })], seen, url)).toBe(-1);
    expect(decidingRule([rule({ op: 'contains', value: 'deals' })], seen, url)).toBe(0);
  });

  it('looks at the campaign and at the page', () => {
    const eid = rule({ field: 'utm_campaign', op: 'contains', value: 'eid' });
    expect(decidingRule([eid], seen, url)).toBe(0);
    expect(decidingRule([rule({ field: 'landing', value: '/ar/offers' })], seen, url)).toBe(0);
  });

  it('never matches an empty part of the link', () => {
    const empty = { source: '', medium: '', campaign: null, referrer: '' };
    expect(decidingRule([rule({ op: 'contains', value: 'a' })], empty, 'no link')).toBe(-1);
    expect(decidingRule([rule({ value: ' ' })], seen, url)).toBe(-1);
  });
});

describe('the list of rules', () => {
  it('moves a rule and stops at the ends', () => {
    expect(move(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
    expect(move(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(move(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
  });

  it('sends rules without the identity they have on screen', () => {
    expect(fromDraft(toDraft([rule({ value: ' gulfdeals ' })]))).toEqual([rule({})]);
  });
});
