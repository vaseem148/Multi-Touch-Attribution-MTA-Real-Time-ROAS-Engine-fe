import { CLICK_MODELS, type Credit, type OwnJourney } from '@/lib/api/types';
import type { CreditStep } from '@/lib/credit';

/**
 * The buyer's visits for the credit figure. When the order is known from other devices too, their
 * visits are only counted by the API. Click models always share out the whole order, so what is
 * missing belongs to those visits and gets one row. The calibrated model may share out more or less
 * than the order, so there the remainder could be anything: it is left out.
 */
export function ownSteps(
  journey: OwnJourney,
  total: number,
  others: { name: string; hint: string },
): CreditStep[] {
  const steps: CreditStep[] = journey.steps.map((step, index) => ({
    key: `own-${index}`,
    ...step,
  }));
  if (!journey.otherDevices) return steps;
  const credit: Credit = {};
  for (const model of CLICK_MODELS) {
    const known = steps.map((step) => step.credit[model]);
    if (steps.length && known.every((value) => value === undefined)) continue;
    const shared = known.reduce<number>((sum, value) => sum + (value ?? 0), 0);
    credit[model] = Math.max(0, Math.round((total - shared) * 100) / 100);
  }
  return [
    ...steps.map((step) => ({ ...step, credit: { ...step.credit, calibrated: undefined } })),
    { key: 'others', at: steps[0]?.at ?? '', channel: 'other', campaign: null, credit, ...others },
  ];
}
