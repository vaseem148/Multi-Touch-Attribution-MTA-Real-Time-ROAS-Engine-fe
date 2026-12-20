'use client';

import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import * as text from './format';
import { useOptionalWorkspace } from './workspace';

/** The demo shop's currency, used where no shop is open: the landing page and the storefront. */
const DEMO_CURRENCY = 'AED';

/** Formatters bound to the language of the page and the currency of the shop. */
export function makeFormat(locale: string, currency: string) {
  const dash = (value: number | null | undefined, format: (known: number) => string) =>
    value === null || value === undefined || Number.isNaN(value) ? '–' : format(value);
  return {
    locale,
    currency,
    money: (value: number | null | undefined, options?: text.MoneyOptions) =>
      dash(value, (known) => text.formatMoney(known, locale, currency, options)),
    moneyShort: (value: number | null | undefined) =>
      dash(value, (known) => text.formatMoney(known, locale, currency, { compact: true })),
    /** For axes, where the unit is in the title. */
    compact: (value: number | null | undefined) =>
      dash(value, (known) => text.formatCompact(known, locale)),
    number: (value: number | null | undefined, digits?: number) =>
      dash(value, (known) => text.formatNumber(known, locale, digits)),
    ratio: (value: number | null | undefined, digits?: number) =>
      dash(value, (known) => text.formatRatio(known, locale, digits)),
    percent: (value: number | null | undefined, digits?: number) =>
      dash(value, (known) => text.formatPercent(known, locale, digits)),
    change: (value: number | null | undefined, digits?: number) =>
      dash(value, (known) => text.formatChange(known, locale, digits)),
    signed: (value: number | null | undefined, digits?: number) =>
      dash(value, (known) => text.formatSigned(known, locale, digits)),
    factor: (value: number | null | undefined) =>
      dash(value, (known) => text.formatFactor(known, locale)),
    date: (value: string) => text.formatDate(value, locale),
    dateYear: (value: string) => text.formatDateYear(value, locale),
    weekday: (value: string) => text.formatWeekday(value, locale),
    time: (value: string) => text.formatTime(value, locale),
    dateTime: (value: string) => text.formatDateTime(value, locale),
    relative: (value: string, now: number) => text.formatRelative(value, locale, now),
    period: (value: { first: string; last: string }) => text.formatPeriod(value, locale),
    list: (items: readonly string[]) => text.formatList(items, locale),
  };
}

export type Format = ReturnType<typeof makeFormat>;

export function useFormat(): Format {
  const locale = useLocale();
  const currency = useOptionalWorkspace()?.workspace.currency ?? DEMO_CURRENCY;
  return useMemo(() => makeFormat(locale, currency), [locale, currency]);
}
