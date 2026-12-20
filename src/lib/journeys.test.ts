import { describe, expect, it } from 'vitest';
import { clearestOpener, isAfterWeek, isSeveral, rolesOf, shareWhere } from './journeys';

const bucket = (key: string, orders: number) => ({ key, orders, revenue: orders * 100 });
const role = (channel: string, first: number, last: number) => ({
  channel,
  first,
  last,
  middle: 0,
  alone: 0,
});

describe('shares of orders', () => {
  it('counts journeys with more than one visit', () => {
    expect(shareWhere([bucket('1', 30), bucket('2', 50), bucket('8+', 20)], isSeveral)).toBe(0.7);
  });

  it('counts journeys of a week or longer', () => {
    const days = [bucket('0-1', 40), bucket('3-7', 20), bucket('7-14', 25), bucket('21+', 15)];
    expect(shareWhere(days, isAfterWeek)).toBe(0.4);
  });

  it('has no share without orders', () => {
    expect(shareWhere([], isSeveral)).toBeNull();
    expect(shareWhere([bucket('1', 0)], isSeveral)).toBeNull();
  });
});

describe('roles', () => {
  const rows = rolesOf([
    role('google_brand', 20, 80),
    role('tiktok', 60, 15),
    role('referral', 3, 0),
    role('email', 0, 0),
  ]);

  it('goes from the opener to the closer and leaves out channels without a role', () => {
    expect(rows.map((row) => row.channel)).toEqual(['referral', 'tiktok', 'google_brand']);
    expect(rows[1].lean).toBe(0.8);
  });

  it('names an opener only when it has enough journeys', () => {
    expect(clearestOpener(rows)?.channel).toBe('tiktok');
    expect(clearestOpener(rolesOf([role('direct', 10, 90)]))).toBeNull();
  });
});
