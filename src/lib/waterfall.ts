import type { Effect } from './api/types';

export const CAUSES = ['budgetMix', 'conversionRate', 'orderValue', 'clickPrice', 'other'] as const;
export type Cause = (typeof CAUSES)[number];

export interface WaterfallStep {
  cause: Cause;
  from: number;
  to: number;
  value: number;
}

/**
 * The way from the old ROAS to the new one, one step per cause, summed over the channels. Causes
 * that moved nothing are left out, except the four that every reader expects.
 */
export function waterfallOf(before: number, effects: readonly Effect[]): WaterfallStep[] {
  let level = before;
  return CAUSES.flatMap((cause) => {
    const value = effects.reduce((sum, effect) => sum + effect[cause], 0);
    if (cause === 'other' && Math.abs(value) < 0.005) return [];
    const step = { cause, from: level, to: level + value, value };
    level += value;
    return [step];
  });
}
