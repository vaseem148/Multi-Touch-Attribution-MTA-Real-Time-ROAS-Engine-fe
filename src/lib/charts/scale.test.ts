import { describe, expect, it } from 'vitest';
import {
  areaPath,
  columnPath,
  flowPath,
  gappedPath,
  keepApart,
  labelEvery,
  linearScale,
  linePath,
  niceTicks,
  ribbonPath,
  spreadApart,
  tickDigits,
} from './scale';

describe('linearScale', () => {
  it('maps and inverts, also upside down', () => {
    const y = linearScale([0, 10], [100, 0]);
    expect(y(0)).toBe(100);
    expect(y(7.5)).toBe(25);
    expect(y.invert(25)).toBe(7.5);
  });

  it('survives a domain without width', () => {
    expect(linearScale([3, 3], [0, 10])(3)).toBe(0);
  });
});

describe('niceTicks', () => {
  it('encloses the data with round steps', () => {
    expect(niceTicks(0, 2.82)).toEqual([0, 1, 2, 3]);
    expect(niceTicks(0, 0.9, 4)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(niceTicks(0, 41_000)).toEqual([0, 20_000, 40_000, 60_000]);
  });

  it('covers negative values and always contains zero between the ends', () => {
    expect(niceTicks(-5.55, 11.6, 5)).toEqual([-10, -5, 0, 5, 10, 15]);
    expect(niceTicks(-48_000, 41_000, 4)).toContain(0);
  });

  it('counts in whole numbers when asked to', () => {
    expect(niceTicks(0, 3, 4, true)).toEqual([0, 1, 2, 3]);
    expect(niceTicks(0, 11, 4, true)).toEqual([0, 5, 10, 15]);
    expect(niceTicks(0, 0, 4, true)).toEqual([0, 1]);
  });

  it('has no floating point dust', () => {
    expect(niceTicks(0, 0.3, 3)).toEqual([0, 0.1, 0.2, 0.3]);
  });
});

describe('labelEvery', () => {
  it('always labels the last position and keeps the distance', () => {
    expect(labelEvery(28, 560, 70)).toEqual([3, 7, 11, 15, 19, 23, 27]);
    expect(labelEvery(3, 900, 70)).toEqual([0, 1, 2]);
    expect(labelEvery(1, 900, 70)).toEqual([0]);
    expect(labelEvery(0, 900, 70)).toEqual([]);
  });
});

describe('tickDigits', () => {
  it('follows the step, not the values', () => {
    expect(tickDigits([1.75, 2, 2.25])).toBe(2);
    expect(tickDigits([0, 0.5, 1])).toBe(1);
    expect(tickDigits([0, 2.5, 5])).toBe(1);
    expect(tickDigits([0, 20, 40])).toBe(0);
    expect(tickDigits([0.1, 0.30000000000000004])).toBe(1);
    expect(tickDigits([3])).toBe(0);
  });
});

describe('keepApart', () => {
  it('leaves out the label before the last one when they would touch', () => {
    expect(keepApart([20, 120, 210, 240], [40, 40, 40, 40])).toEqual([true, true, false, true]);
    expect(keepApart([20, 120, 220], [40, 40, 40])).toEqual([true, true, true]);
    expect(keepApart([], [])).toEqual([]);
  });
});

describe('paths', () => {
  it('draws lines, holes and areas', () => {
    expect(
      linePath([
        { x: 0, y: 1 },
        { x: 2, y: 3.456 },
      ]),
    ).toBe('M0,1L2,3.46');
    expect(gappedPath([{ x: 0, y: 0 }, null, { x: 2, y: 2 }, { x: 3, y: 3 }])).toBe('M0,0M2,2L3,3');
    expect(areaPath([], [])).toBe('');
  });

  it('never rounds a corner by more than the column has', () => {
    expect(columnPath(0, 9, 10, 1, 4)).toContain('V10');
    expect(columnPath(0, 10, 10, 0, 4)).toBe('M0,10V10Q0,10 0,10H10Q10,10 10,10V10Z');
  });

  it('starts and ends a ribbon at its two spans', () => {
    const ribbon = ribbonPath({ x: 0, top: 0, bottom: 10 }, { x: 100, top: 40, bottom: 44 });
    expect(ribbon.startsWith('M0,0C50,0 50,40 100,40V44')).toBe(true);
    expect(ribbon.endsWith('0,10Z')).toBe(true);
    expect(flowPath({ x: 0, y: 5 }, { x: 100, y: 42 })).toBe('M0,5C50,5 50,42 100,42');
  });
});

describe('spreadApart', () => {
  it('leaves labels alone that have room', () => {
    expect(spreadApart([10, 40, 90], 14, 0, 100)).toEqual([10, 40, 90]);
  });

  it('separates close labels, in any input order, inside the limits', () => {
    expect(spreadApart([52, 50], 14, 0, 100)).toEqual([64, 50]);
    const crowded = spreadApart([98, 97, 99], 14, 0, 100);
    expect(Math.max(...crowded)).toBeLessThanOrEqual(100);
    const sorted = [...crowded].sort((a, b) => a - b);
    expect(sorted[1] - sorted[0]).toBeGreaterThanOrEqual(14);
    expect(sorted[2] - sorted[1]).toBeGreaterThanOrEqual(14);
  });
});
