// The API stores UTC (ISO 8601). Everything is shown in Gulf Standard Time, with Latin digits in
// both languages so numbers line up with the ad platforms and exports they are compared with.
export const TIME_ZONE = 'Asia/Dubai';

export const intlLocale = (locale: string) => (locale === 'ar' ? 'ar-AE-u-nu-latn' : 'en-AE');

const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Calendar days ("2026-11-30") have no time zone: anchor them at noon UTC so they never shift. */
const toDate = (value: string) => new Date(isDay(value) ? `${value}T12:00:00Z` : value);

const formatters = new Map<string, Intl.DateTimeFormat | Intl.NumberFormat>();
function cached<T extends Intl.DateTimeFormat | Intl.NumberFormat>(key: string, make: () => T): T {
  const known = formatters.get(key) as T | undefined;
  if (known) return known;
  const made = make();
  formatters.set(key, made);
  return made;
}

function formatWith(value: string, locale: string, options: Intl.DateTimeFormatOptions): string {
  const formatter = cached(
    `d|${locale}|${JSON.stringify(options)}`,
    () => new Intl.DateTimeFormat(intlLocale(locale), { timeZone: TIME_ZONE, ...options }),
  );
  return formatter.format(toDate(value));
}

export const formatDate = (value: string, locale: string) =>
  formatWith(value, locale, { day: 'numeric', month: 'short' });

export const formatDateYear = (value: string, locale: string) =>
  formatWith(value, locale, { day: 'numeric', month: 'short', year: 'numeric' });

export const formatWeekday = (value: string, locale: string) =>
  formatWith(value, locale, { weekday: 'short', day: 'numeric', month: 'short' });

export const formatTime = (value: string, locale: string) =>
  formatWith(value, locale, { hour: 'numeric', minute: '2-digit' });

export const formatDateTime = (value: string, locale: string) =>
  formatWith(value, locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

/** "28 Nov to 4 Dec", as a pair so each language can join it with its own words. */
export const formatPeriod = (period: { first: string; last: string }, locale: string) => ({
  first: formatDate(period.first, locale),
  last: formatDate(period.last, locale),
});

/** "a, b" in English and "a، b" in Arabic, which has its own comma. */
export const formatList = (items: readonly string[], locale: string) =>
  items.join(locale === 'ar' ? '، ' : ', ');

/** A real minus sign instead of a hyphen. Arabic output keeps the mark that holds it in place. */
const withMinus = (text: string) => text.replace(/-/g, '−');

function number(value: number, locale: string, options: Intl.NumberFormatOptions): string {
  const formatter = cached(
    `n|${locale}|${JSON.stringify(options)}`,
    () => new Intl.NumberFormat(intlLocale(locale), options),
  );
  // "−0" says nothing that "0" does not.
  return withMinus(formatter.format(Object.is(value, -0) ? 0 : value));
}

export const formatNumber = (value: number, locale: string, digits = 0) =>
  number(value, locale, { maximumFractionDigits: digits });

/** 13,545 -> "14K" / "14 ألف". Small numbers stay exact. */
export const formatCompact = (value: number, locale: string, digits = 1) =>
  Math.abs(value) < 10_000
    ? formatNumber(value, locale)
    : number(value, locale, { notation: 'compact', maximumFractionDigits: digits });

/** 0.1136 -> "11%", or "11.4%" with one decimal. */
export const formatPercent = (value: number, locale: string, digits = 0) =>
  number(value, locale, {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

/** Always two decimals, so a column of ROAS values lines up. */
export const formatRatio = (value: number, locale: string, digits = 2) =>
  number(value, locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** 12.7 -> "×12.7": how far an experiment moved a channel's credit. */
export const formatFactor = (value: number, locale: string) =>
  `×${formatRatio(value, locale, value >= 10 ? 1 : 2)}`;

/** "+12%", "−4%", "0%". */
export const formatChange = (value: number, locale: string, digits = 0) =>
  number(value, locale, {
    style: 'percent',
    maximumFractionDigits: digits,
    signDisplay: 'exceptZero',
  });

export const formatSigned = (value: number, locale: string, digits = 0) =>
  number(value, locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: 'exceptZero',
  });

export interface MoneyOptions {
  /** Short form for large amounts: "AED 803K". */
  compact?: boolean;
  /** Show a plus sign for gains. */
  signed?: boolean;
  digits?: number;
}

export function formatMoney(
  value: number,
  locale: string,
  currency: string,
  { compact = false, signed = false, digits = 0 }: MoneyOptions = {},
): string {
  return number(value, locale, {
    style: 'currency',
    currency,
    ...(compact && Math.abs(value) >= 10_000
      ? { notation: 'compact', maximumFractionDigits: 1 }
      : { minimumFractionDigits: digits, maximumFractionDigits: digits }),
    ...(signed ? { signDisplay: 'exceptZero' } : {}),
  });
}

const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

/** The calendar day in the Gulf at a moment in time, as "2026-11-30". */
export const dayAt = (time: number) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(time);

/**
 * "3 days ago", measured from the shop's clock rather than the wall clock: the demo runs faster
 * than real time. A value without a time is compared by whole days, so today reads "today".
 */
export function formatRelative(value: string, locale: string, now: number): string {
  const day = isDay(value);
  const from = day ? Date.parse(dayAt(now)) : now;
  const seconds = Math.round((Date.parse(value) - from) / 1000);
  const relative = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: 'auto' });
  for (const [unit, size] of STEPS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return relative.format(0, day ? 'day' : 'second');
}

/** Relative change, or null when there is nothing to compare with. */
export function changeOf(value: number | null, previous: number | null): number | null {
  if (value === null || previous === null || previous === 0) return null;
  return (value - previous) / Math.abs(previous);
}

/** Two initials for an avatar ("Noura Al Mansoori" -> "NM"). */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    (parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')
  ).toUpperCase();
}
