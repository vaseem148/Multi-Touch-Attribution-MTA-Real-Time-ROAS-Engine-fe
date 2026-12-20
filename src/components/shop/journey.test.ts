import { describe, expect, it } from 'vitest';
import type { OwnJourney } from '@/lib/api/types';
import { modelsOf } from '@/lib/credit';
import { ownSteps } from './journey';

const others = { name: 'Other devices', hint: '2 visits' };
const journey = (otherDevices: number): OwnJourney => ({
  otherDevices,
  steps: [
    {
      at: '2026-12-21T08:50:27Z',
      channel: 'email',
      campaign: 'Email | Weekly edit',
      credit: { last_touch: 279, linear: 93, shapley: 208.6, calibrated: 208.6 },
    },
  ],
});

describe('ownSteps', () => {
  it('passes a journey on one device through', () => {
    const steps = ownSteps(journey(0), 279, others);
    expect(steps).toHaveLength(1);
    expect(steps[0].credit.calibrated).toBe(208.6);
  });

  it('gives the rest of the order to the visits on other devices', () => {
    const steps = ownSteps(journey(2), 279, others);
    expect(steps).toHaveLength(2);
    expect(steps[1]).toMatchObject({ name: 'Other devices', hint: '2 visits' });
    expect(steps[1].credit).toEqual({ last_touch: 0, linear: 186, shapley: 70.4 });
  });

  it('leaves out the calibrated model when the rest is unknown', () => {
    expect(modelsOf(ownSteps(journey(0), 279, others))).toContain('calibrated');
    expect(modelsOf(ownSteps(journey(2), 279, others))).not.toContain('calibrated');
  });
});
