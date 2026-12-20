// How one order's value is divided over the visits before it.
import { type Credit, type Model, MODELS } from './api/types';

/** One visit on the way to an order, in the shape that the landing page, the drawer and the shop share. */
export interface CreditStep {
  key: string;
  at: string;
  channel: string;
  campaign: string | null;
  credit: Credit;
  form?: string | null;
  device?: number | null;
  region?: string | null;
  /** Instead of the channel's name and the time, for a row that stands for several visits. */
  name?: string;
  hint?: string;
}

export interface CreditView {
  /** Money per step, in the order of the steps. */
  values: number[];
  /** What no visit gets: after calibration, the part that would have been bought without an ad. */
  rest: number;
  /** What the steps get beyond the value of the order, when an experiment raised a channel. */
  over: number;
}

/** A cent of rounding is not worth a ribbon. */
const DUST = 0.02;

export function creditOf(steps: readonly CreditStep[], model: Model, total: number): CreditView {
  const values = steps.map((step) => Math.max(0, step.credit[model] ?? 0));
  const difference = total - values.reduce((sum, value) => sum + value, 0);
  return {
    values,
    rest: difference > Math.max(DUST, total * 0.002) ? difference : 0,
    over: -difference > Math.max(DUST, total * 0.002) ? -difference : 0,
  };
}

/** The models that can be shown: all of them, or fewer while nothing has been trained. */
export const modelsOf = (steps: readonly CreditStep[]): Model[] =>
  MODELS.filter((model) => steps.some((step) => step.credit[model] !== undefined));

/**
 * How far experiments moved each step: calibrated credit over Shapley credit. Null where nothing
 * was changed or the step had no credit to begin with.
 */
export function factorsOf(steps: readonly CreditStep[]): (number | null)[] {
  return steps.map(({ credit }) => {
    const before = credit.shapley ?? 0;
    const after = credit.calibrated ?? 0;
    if (before < DUST || after < DUST) return null;
    const factor = after / before;
    return Math.abs(factor - 1) < 0.005 ? null : factor;
  });
}

export interface Slice {
  top: number;
  bottom: number;
}

/**
 * Stacks amounts into one block of `height`: the order, with a slice for every visit. Amounts
 * beyond the value of the order are scaled down together, so the block never grows.
 */
export function slices(values: readonly number[], total: number, height: number): Slice[] {
  const sum = values.reduce((all, value) => all + value, 0);
  const scale = height / Math.max(total, sum, DUST);
  let offset = 0;
  return values.map((value) => {
    const top = offset;
    offset += value * scale;
    return { top, bottom: offset };
  });
}
