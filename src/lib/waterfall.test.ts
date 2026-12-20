import { describe, expect, it } from 'vitest';
import { waterfallOf } from './waterfall';

const effect = (channel: string, values: [number, number, number, number, number]) => ({
  channel,
  budgetMix: values[0],
  conversionRate: values[1],
  orderValue: values[2],
  clickPrice: values[3],
  other: values[4],
  total: values.reduce((a, b) => a + b, 0),
});

describe('waterfallOf', () => {
  it('connects the steps from before to after', () => {
    const steps = waterfallOf(2.5, [
      effect('tiktok', [-0.1, -0.5, 0, 0.4, 0]),
      effect('snapchat', [0.1, 0, -0.1, 0, 0]),
    ]);
    expect(steps.map((step) => step.cause)).toEqual([
      'budgetMix',
      'conversionRate',
      'orderValue',
      'clickPrice',
    ]);
    expect(steps[0]).toMatchObject({ from: 2.5, to: 2.5, value: 0 });
    expect(steps.at(-1)?.to).toBeCloseTo(2.3);
    steps.slice(1).forEach((step, index) => expect(step.from).toBe(steps[index].to));
  });

  it('shows the rest only when there is one', () => {
    expect(waterfallOf(1, [effect('email', [0, 0, 0, 0, 0.2])]).at(-1)?.cause).toBe('other');
  });
});
