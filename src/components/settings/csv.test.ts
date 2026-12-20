import { describe, expect, it } from 'vitest';
import { convertible, decodeCsv, exampleCsv, lineCount, lineProblem } from './csv';

describe('decodeCsv', () => {
  it('reads UTF-8, also with a mark at the start', () => {
    expect(decodeCsv(new TextEncoder().encode('اليوم,الحملة'))).toBe('اليوم,الحملة');
    expect(decodeCsv(new Uint8Array([0xef, 0xbb, 0xbf, 0x41]))).toBe('A');
  });

  it('reads what Excel saves', () => {
    expect(decodeCsv(new Uint8Array([0xff, 0xfe, 0x41, 0x00, 0x27, 0x06]))).toBe('Aا');
    expect(decodeCsv(new Uint8Array([0xc7, 0xe1, 0xed, 0xe6, 0xe3]))).toBe('اليوم');
  });
});

describe('lineProblem', () => {
  it('keeps the value that was wrong', () => {
    expect(lineProblem('not a number: 12,x')).toEqual({ key: 'number', value: '12,x' });
    expect(lineProblem('not a date: yesterday')).toEqual({ key: 'date', value: 'yesterday' });
    expect(lineProblem('the date is out of range: 2031-01-01')).toEqual({
      key: 'dateRange',
      value: '2031-01-01',
    });
  });

  it('knows the problems without a value', () => {
    expect(lineProblem('the campaign is empty').key).toBe('campaign');
    expect(lineProblem('too many impressions or clicks for one day').key).toBe('counts');
    expect(lineProblem('No fixed rate between KWD and AED').key).toBe('currency');
    expect(lineProblem('month must be in 1..12').key).toBe('other');
  });
});

describe('files', () => {
  it('counts lines without the header and empty ones', () => {
    expect(lineCount('Day,Cost\r\n2026-01-01,5\r\n\r\n')).toBe(1);
    expect(lineCount('')).toBe(0);
  });

  it('converts only between currencies with a fixed rate', () => {
    expect(convertible('SAR', 'AED')).toBe(true);
    expect(convertible('KWD', 'AED')).toBe(false);
    expect(convertible('KWD', 'KWD')).toBe(true);
  });

  it('writes an example of finished days', () => {
    const lines = exampleCsv(Date.parse('2026-03-02T08:00:00Z')).split('\n');
    expect(lines).toHaveLength(7);
    expect(lines[1]).toBe('2026-02-27,Brand search,210.50,3100,240');
    expect(lines.at(-1)).toMatch(/^2026-03-01,Shopping gifts,/);
  });
});
