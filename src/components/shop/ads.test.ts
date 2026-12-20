import { describe, expect, it } from 'vitest';
import { adOf, ADS, channelOf, parseVisits, withVisit } from './ads';

describe('ads', () => {
  it('finds the ad behind a link', () => {
    for (const ad of ADS) expect(adOf(`?${ad.query}`)).toBe(ad);
    expect(adOf('')).toBeUndefined();
    expect(adOf('?utm_campaign=spring')).toBeUndefined();
  });

  it('calls a visit without tags direct, and an unknown link unknown', () => {
    expect(channelOf('')).toBe('direct');
    expect(channelOf('?tab=1')).toBe('direct');
    expect(channelOf('?gclid=abc')).toBeNull();
    expect(channelOf('?utm_source=tiktok&utm_medium=paid_social&utm_campaign=tt_spark')).toBe(
      'tiktok',
    );
  });
});

describe('visits', () => {
  const session = (id: string, search = '') =>
    JSON.stringify({ id, at: 1, seen: 2, pages: 1, search, url: 'x' });

  it('reads nothing from damaged storage', () => {
    expect(parseVisits(null)).toEqual([]);
    expect(parseVisits('{')).toEqual([]);
    expect(parseVisits('{"id":"a"}')).toEqual([]);
    expect(parseVisits('[null, 3, {"id":"a","at":1,"search":""}]')).toEqual([
      { id: 'a', at: 1, search: '' },
    ]);
  });

  it('adds a visit once and keeps only what it needs', () => {
    const first = withVisit([], session('a', '?utm_campaign=tt_spark'));
    expect(first).toEqual([{ id: 'a', at: 1, search: '?utm_campaign=tt_spark' }]);
    expect(withVisit(first, session('a'))).toBe(first);
    expect(withVisit(first, null)).toBe(first);
    expect(withVisit(first, 'broken')).toBe(first);
    expect(withVisit(first, session('b')).map((visit) => visit.id)).toEqual(['a', 'b']);
  });

  it('forgets the oldest visits of a long list', () => {
    let visits = parseVisits('[]');
    for (let index = 0; index < 20; index += 1) visits = withVisit(visits, session(`v${index}`));
    expect(visits).toHaveLength(12);
    expect(visits.at(-1)?.id).toBe('v19');
  });
});
