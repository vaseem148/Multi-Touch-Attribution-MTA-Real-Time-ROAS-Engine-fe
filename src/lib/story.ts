// Every number of the public landing page, in one place. The page makes no API calls, so these were
// measured once in the simulated demo shop (28 weeks, the same seed as the demo database) and have to
// be replaced here when the simulation or a model changes. Nothing else on the page is a number.
import type { Model } from './api/types';
import type { CreditStep } from './credit';

/** How much of the credit a model gives to the channels that really earned it, 0 to 1. */
export const ACCURACY: readonly { model: Model; value: number }[] = [
  { model: 'first_touch', value: 0.588 },
  { model: 'last_touch', value: 0.603 },
  { model: 'last_non_direct', value: 0.631 },
  { model: 'linear', value: 0.63 },
  { model: 'position', value: 0.632 },
  { model: 'time_decay', value: 0.631 },
  { model: 'markov', value: 0.593 },
  { model: 'shapley', value: 0.626 },
  { model: 'calibrated', value: 0.734 },
];

/** Geo experiments: return on ad spend, measured with its 90% interval, beside what others say. */
export const EXPERIMENTS: readonly {
  channel: string;
  measured: number;
  low: number;
  high: number;
  truth: number;
  click: number;
  claim: number;
}[] = [
  {
    channel: 'google_brand',
    measured: -0.13,
    low: -6.87,
    high: 6.61,
    truth: 0,
    click: 5.74,
    claim: 11.59,
  },
  {
    channel: 'tiktok',
    measured: 2.79,
    low: 1.25,
    high: 4.34,
    truth: 3.05,
    click: 0.2,
    claim: 3.88,
  },
  {
    channel: 'meta_prospecting',
    measured: 2.17,
    low: 1.01,
    high: 3.33,
    truth: 2.24,
    click: 0.7,
    claim: 2.78,
  },
];

/**
 * Budget plans made with the same total: the extra revenue a day that the model promised, and what
 * the simulator earned when the plan was lived through for 28 days. AED.
 */
export const PLANS: readonly { model: Model; promised: number; earned: number }[] = [
  { model: 'first_touch', promised: 2172, earned: -1166 },
  { model: 'last_touch', promised: 2903, earned: -1698 },
  { model: 'linear', promised: 2727, earned: -1699 },
  { model: 'markov', promised: 3487, earned: -1699 },
  { model: 'shapley', promised: 3231, earned: -1671 },
  { model: 'calibrated', promised: 1940, earned: 341 },
];

/** One order of the simulated shop with the credit that every model gives to its four visits. */
export const EXAMPLE: { number: string; revenue: number; steps: readonly CreditStep[] } = {
  number: 'SS-166066',
  revenue: 230,
  steps: [
    {
      key: '1',
      at: '2026-08-09T14:05:56Z',
      channel: 'tiktok',
      campaign: 'TikTok | Creator remix | AR',
      form: 'mobile',
      credit: {
        first_touch: 230,
        last_touch: 0,
        last_non_direct: 0,
        linear: 57.5,
        position: 92,
        time_decay: 13.33,
        markov: 8.67,
        shapley: 1.77,
        calibrated: 10.39,
      },
    },
    {
      key: '2',
      at: '2026-08-14T17:41:42Z',
      channel: 'google_generic',
      campaign: 'Google | Shopping | Candles',
      form: 'mobile',
      credit: {
        first_touch: 0,
        last_touch: 0,
        last_non_direct: 0,
        linear: 57.5,
        position: 23,
        time_decay: 22.21,
        markov: 79.91,
        shapley: 58.31,
        calibrated: 58.31,
      },
    },
    {
      key: '3',
      at: '2026-08-18T18:12:40Z',
      channel: 'organic_search',
      campaign: null,
      form: 'mobile',
      credit: {
        first_touch: 0,
        last_touch: 0,
        last_non_direct: 0,
        linear: 57.5,
        position: 23,
        time_decay: 33.07,
        markov: 68.69,
        shapley: 60.93,
        calibrated: 60.93,
      },
    },
    {
      key: '4',
      at: '2026-09-03T18:25:43Z',
      channel: 'google_brand',
      campaign: 'Google | Brand | EN',
      form: 'mobile',
      credit: {
        first_touch: 0,
        last_touch: 230,
        last_non_direct: 230,
        linear: 57.5,
        position: 92,
        time_decay: 161.39,
        markov: 72.73,
        shapley: 108.99,
        calibrated: 38.42,
      },
    },
  ],
};

/** The regions without TikTok ads in its experiment. */
export const PAUSED: readonly string[] = [
  'sharjah',
  'ajman',
  'ras_al_khaimah',
  'riyadh',
  'dammam',
  'kuwait_city',
  'manama',
  'muscat',
];
