import { describe, expect, it } from 'vitest';
import {
  changeOf,
  formatChange,
  formatCompact,
  formatDate,
  formatFactor,
  formatList,
  formatMoney,
  formatRatio,
  formatRelative,
  formatSigned,
} from './format';

// 08:00 in Dubai on 30 November.
const NOW = Date.parse('2026-11-30T04:00:00Z');
/** Without the invisible marks that keep numbers in order inside Arabic text. */
const visible = (text: string) =>
  text.replace(/[\u200e\u200f\u00a0]/g, (mark) => (mark === '\u00a0' ? ' ' : ''));

describe('relative dates', () => {
  it('compares plain dates by whole days, so today is never "in 4 hours"', () => {
    expect(formatRelative('2026-11-30', 'en', NOW)).toBe('today');
    expect(formatRelative('2026-11-29', 'en', NOW)).toBe('yesterday');
    expect(formatRelative('2026-11-16', 'en', NOW)).toBe('2 weeks ago');
    expect(formatRelative('2026-11-30', 'ar', NOW)).toBe('اليوم');
  });

  it('takes "today" from the Gulf, not from UTC', () => {
    const justAfterMidnight = Date.parse('2026-11-30T20:30:00Z'); // 00:30 on 1 December
    expect(formatRelative('2026-12-01', 'en', justAfterMidnight)).toBe('today');
  });

  it('measures full timestamps to the minute', () => {
    expect(formatRelative('2026-11-30T03:58:00Z', 'en', NOW)).toBe('2 minutes ago');
    expect(formatRelative('2026-11-30T01:00:00Z', 'en', NOW)).toBe('3 hours ago');
  });
});

describe('dates and lists', () => {
  it('never shifts a plain date across midnight', () => {
    expect(formatDate('2026-11-30', 'en')).toMatch(/30/);
    expect(formatDate('2026-12-01', 'en')).toMatch(/^1 /);
  });

  it('uses the Arabic comma in Arabic', () => {
    expect(formatList(['a', 'b'], 'en')).toBe('a, b');
    expect(formatList(['أ', 'ب'], 'ar')).toBe('أ، ب');
  });
});

describe('numbers', () => {
  it('writes money with the currency of the shop', () => {
    expect(visible(formatMoney(803339.05, 'en', 'AED'))).toBe('AED 803,339');
    expect(visible(formatMoney(803339.05, 'en', 'AED', { compact: true }))).toBe('AED 803.3K');
    expect(visible(formatMoney(950, 'en', 'AED', { compact: true }))).toBe('AED 950');
    expect(visible(formatMoney(1.5, 'en', 'KWD', { digits: 3 }))).toBe('KWD 1.500');
  });

  it('keeps Latin digits in Arabic', () => {
    expect(visible(formatMoney(1234, 'ar', 'AED'))).toMatch(/^1,234 د\.إ\.$/);
  });

  it('uses a real minus sign and never writes minus zero', () => {
    expect(formatRatio(-0.81, 'en')).toBe('−0.81');
    expect(visible(formatRatio(-0.81, 'ar'))).toBe('−0.81');
    expect(formatSigned(-0, 'en')).toBe('0');
    expect(visible(formatMoney(-1449, 'en', 'AED', { signed: true }))).toBe('−AED 1,449');
    expect(visible(formatMoney(1449, 'en', 'AED', { signed: true }))).toBe('+AED 1,449');
  });

  it('lines up ratios and shortens only large counts', () => {
    expect(formatRatio(3, 'en')).toBe('3.00');
    expect(formatCompact(9999, 'en')).toBe('9,999');
    expect(formatCompact(13545, 'en')).toBe('13.5K');
    expect(formatFactor(12.717, 'en')).toBe('×12.7');
    expect(formatFactor(0.3003, 'en')).toBe('×0.30');
  });

  it('says nothing about change when there was nothing before', () => {
    expect(changeOf(5, 0)).toBeNull();
    expect(changeOf(null, 4)).toBeNull();
    expect(changeOf(2, 4)).toBe(-0.5);
    expect(formatChange(-0.5, 'en')).toBe('−50%');
    expect(formatChange(0.123, 'en', 1)).toBe('+12.3%');
  });
});
