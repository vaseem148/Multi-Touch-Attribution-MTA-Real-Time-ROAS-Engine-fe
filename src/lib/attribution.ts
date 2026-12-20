// Comparing models with each other and with the truth, with the measure that the API grades them by.
import { CLICK_MODELS, type Model, MODELS, type ModelsReport } from './api/types';
import { MARKETING } from './channels';

type Amounts = Readonly<Record<string, number>>;

const sum = (amounts: Amounts) => Object.values(amounts).reduce((all, value) => all + value, 0);

/** Share of revenue per marketing channel, and everything else as one share. */
export function marketingShares(revenue: Amounts, total = sum(revenue)): number[] {
  if (total <= 0) return [...MARKETING.map(() => 0), 1];
  const shares = MARKETING.map((channel) => (revenue[channel] ?? 0) / total);
  return [...shares, 1 - shares.reduce((all, share) => all + share, 0)];
}

/** The part of revenue that two ways of splitting it put in the same place: 1 is identical. */
export function agreement(a: Amounts, b: Amounts): number {
  const left = marketingShares(a);
  const right = marketingShares(b);
  return 1 - left.reduce((wrong, share, index) => wrong + Math.abs(share - right[index]), 0) / 2;
}

/** How much the click models agree with each other: the mean over every pair of them. */
export function clickAgreement(revenue: ModelsReport['revenue']): number | null {
  const known = CLICK_MODELS.flatMap((model) => {
    const amounts = revenue[model];
    return amounts ? [amounts] : [];
  });
  const pairs: number[] = [];
  known.forEach((a, i) => {
    for (const b of known.slice(i + 1)) pairs.push(agreement(a, b));
  });
  return pairs.length ? pairs.reduce((all, value) => all + value, 0) / pairs.length : null;
}

export interface Track {
  channel: string;
  /** One value per click model that has been computed, in the order of the models. */
  clicks: { model: (typeof CLICK_MODELS)[number]; value: number }[];
  calibrated: number | null;
  truth: number | null;
  claim: number | null;
}

/** One row per marketing channel: where every model, the platform and the truth put its revenue. */
export function tracksOf(report: ModelsReport): Track[] {
  return MARKETING.filter((channel) => report.channels.includes(channel)).map((channel) => ({
    channel,
    clicks: CLICK_MODELS.flatMap((model) => {
      const revenue = report.revenue[model];
      return revenue ? [{ model, value: revenue[channel] ?? 0 }] : [];
    }),
    calibrated: report.revenue.calibrated ? (report.revenue.calibrated[channel] ?? 0) : null,
    truth: report.truth ? (report.truth[channel] ?? 0) : null,
    claim: report.platformRevenue[channel] || null,
  }));
}

/** The row of the matrix for revenue that no marketing channel gets. */
export const REST = 'rest';

export interface MatrixCell {
  money: number;
  share: number;
  /** Share beyond the truth: positive is too much. Null where the truth is unknown. */
  error: number | null;
}
export interface MatrixRow {
  channel: string;
  cells: Partial<Record<Model, MatrixCell>>;
  truth: { money: number; share: number } | null;
}

const rowsOf = (amounts: Amounts, channels: readonly string[]) => {
  const total = sum(amounts);
  const money = channels.map((channel) => amounts[channel] ?? 0);
  const rest = total - money.reduce((all, value) => all + value, 0);
  return [...money, rest].map((value) => ({ money: value, share: total > 0 ? value / total : 0 }));
};

/**
 * Every model as a column, every marketing channel as a row, and one last row for the rest. The
 * error is measured in shares of revenue, as the API grades a model, so columns compare fairly.
 */
export function matrixOf(report: ModelsReport): MatrixRow[] {
  const channels = MARKETING.filter((channel) => report.channels.includes(channel));
  const truth = report.truth ? rowsOf(report.truth, channels) : null;
  const columns = MODELS.flatMap((model) => {
    const revenue = report.revenue[model];
    return revenue && sum(revenue) > 0 ? [{ model, rows: rowsOf(revenue, channels) }] : [];
  });
  return [...channels, REST].map((channel, index) => ({
    channel,
    truth: truth?.[index] ?? null,
    cells: Object.fromEntries(
      columns.map(({ model, rows }) => [
        model,
        { ...rows[index], error: truth ? rows[index].share - truth[index].share : null },
      ]),
    ),
  }));
}
