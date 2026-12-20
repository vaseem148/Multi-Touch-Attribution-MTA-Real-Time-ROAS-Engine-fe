// The report filters of the header: a period and a credit model. They live in the URL, so a view can
// be shared, and are remembered, so they survive a click to another page.
import { type Model, MODELS } from './api/types';

export const PRESETS = [7, 28, 90] as const;
export const DEFAULT_DAYS = 28;
/** The API refuses longer reports. */
export const MAX_DAYS = 400;

export type PeriodFilter = { days: number } | { from: string; to: string };
export interface Filters {
  period: PeriodFilter;
  model: Model;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (value: string | null): value is string =>
  value !== null && DAY.test(value) && !Number.isNaN(Date.parse(value));
const isModel = (value: string | null): value is Model => MODELS.some((model) => model === value);

/** Days from first to last, both included. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;

/** The period in a query string, or null when it has none that the API would accept. */
export function periodIn(params: URLSearchParams): PeriodFilter | null {
  const from = params.get('from');
  const to = params.get('to');
  if (isDay(from) && isDay(to)) {
    const days = daysBetween(from, to);
    return days >= 1 && days <= MAX_DAYS ? { from, to } : null;
  }
  const days = Number(params.get('days'));
  return Number.isInteger(days) && days >= 1 && days <= MAX_DAYS ? { days } : null;
}

export function modelIn(params: URLSearchParams): Model | null {
  const model = params.get('model');
  return isModel(model) ? model : null;
}

/** The URL wins, then what was chosen last, then the defaults of the shop. */
export function resolveFilters(
  url: URLSearchParams,
  remembered: string | null,
  defaultModel: Model,
): Filters {
  const last = new URLSearchParams(remembered ?? '');
  return {
    period: periodIn(url) ?? periodIn(last) ?? { days: DEFAULT_DAYS },
    model: modelIn(url) ?? modelIn(last) ?? defaultModel,
  };
}

/** Writes the filters into a query string. Defaults are left out, so plain links stay plain. */
export function withFilters(
  params: URLSearchParams,
  filters: Filters,
  defaultModel: Model | null,
): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of ['days', 'from', 'to', 'model']) next.delete(key);
  const { period, model } = filters;
  if ('from' in period) {
    next.set('from', period.from);
    next.set('to', period.to);
  } else if (period.days !== DEFAULT_DAYS) next.set('days', String(period.days));
  if (model !== defaultModel) next.set('model', model);
  return next;
}

/** The query parameters for the API. */
export const periodQuery = (period: PeriodFilter): Record<string, string | number> =>
  'from' in period ? { from: period.from, to: period.to } : { days: period.days };
