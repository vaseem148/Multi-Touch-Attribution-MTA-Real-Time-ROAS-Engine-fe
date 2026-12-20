'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';
import { niceTicks, tickDigits } from '@/lib/charts/scale';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { Mark, type MarkKind, MarkLegend } from './marks';

export interface IntervalRow {
  key: string;
  label: ReactNode;
  /** The same label as plain text, for screen readers. */
  name: string;
  measured: number | null;
  low: number | null;
  high: number | null;
  click?: number | null;
  claim?: number | null;
  truth?: number | null;
}

const KINDS = ['measured', 'truth', 'click', 'claim'] as const;

/**
 * ROAS measured by experiments, with the 90% interval, next to what the click model and the platform
 * say. Positions are percentages of the plot, so the figure needs no measuring and cannot jump.
 */
export function IntervalPlot({
  rows,
  legend = true,
  words,
  className,
}: {
  rows: readonly IntervalRow[];
  legend?: boolean;
  /** For another measure than ROAS: its names, the unit of the axis and how to print a value. */
  words?: {
    title: string;
    axis: string;
    labels: Partial<Record<(typeof KINDS)[number], string>>;
    text: (value: number) => string;
    tick: (value: number) => string;
  };
  className?: string;
}) {
  const t = useTranslations('evidence');
  const format = useFormat();
  const id = useId();
  const values = rows
    .flatMap((row) => [row.low, row.high, row.measured, row.click, row.claim, row.truth])
    .filter((value): value is number => typeof value === 'number');
  const ticks = niceTicks(Math.min(0, ...values), Math.max(1, ...values), 5);
  const [first, last] = [ticks[0], ticks.at(-1) ?? 1];
  const at = (value: number) => `${((value - first) / (last - first)) * 100}%`;
  const used = KINDS.filter((kind) => rows.some((row) => typeof row[kind] === 'number'));
  const label: Record<(typeof KINDS)[number], string> = {
    measured: t('measured'),
    truth: t('truth'),
    click: t('click'),
    claim: t('claim'),
    ...words?.labels,
  };
  const text = words?.text ?? ((value: number) => format.ratio(value));
  const tickText = words?.tick ?? ((value: number) => format.ratio(value, tickDigits(ticks)));

  return (
    <figure className={className} aria-labelledby={id}>
      <figcaption id={id} className="sr-only">
        {words?.title ?? t('plot')}
      </figcaption>
      {legend ? (
        <MarkLegend items={used.map((kind) => ({ kind, label: label[kind] }))} className="mb-4" />
      ) : null}
      <ul>
        {rows.map((row) => (
          <li
            key={row.key}
            className="grid items-center gap-x-4 sm:grid-cols-[10.5rem_1fr]"
            data-interval={row.key}
          >
            <div className="min-w-0 pt-2 text-sm font-medium sm:pt-0">{row.label}</div>
            <div dir="ltr" className="relative h-11">
              {ticks.map((tick) => (
                <span
                  key={tick}
                  className={cn('absolute inset-y-0 w-px', tick === 0 ? 'bg-axis' : 'bg-grid')}
                  style={{ left: at(tick) }}
                />
              ))}
              {row.low !== null && row.high !== null ? (
                <span
                  className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-truth/25"
                  style={{ left: at(row.low), right: `calc(100% - ${at(row.high)})` }}
                />
              ) : null}
              {used.map((kind) => {
                const value = row[kind];
                if (typeof value !== 'number') return null;
                return <PlotMark key={kind} kind={kind} left={at(value)} />;
              })}
              <span className="sr-only">
                {used
                  .flatMap((kind) => {
                    const value = row[kind];
                    if (typeof value !== 'number') return [];
                    const range =
                      kind === 'measured' && row.low !== null && row.high !== null
                        ? ` (${t('range', { low: text(row.low), high: text(row.high) })})`
                        : '';
                    return [`${label[kind]}: ${text(value)}${range}`];
                  })
                  .join('. ')}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <div className="grid gap-x-4 sm:grid-cols-[10.5rem_1fr]" aria-hidden>
        <span className="hidden text-xs text-muted-foreground sm:block">
          {words?.axis ?? t('axis')}
        </span>
        <div dir="ltr" className="relative h-5">
          {ticks.map((tick, index) => (
            <span
              key={tick}
              className={cn(
                'absolute top-1 -translate-x-1/2 text-[11px] text-muted-foreground tabular',
                index === 0 && 'translate-x-0',
                index === ticks.length - 1 && '-translate-x-full',
              )}
              style={{ left: at(tick) }}
            >
              {tickText(tick)}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}

function PlotMark({ kind, left }: { kind: MarkKind; left: string }) {
  return (
    <span className="absolute top-1/2 -translate-1/2" style={{ left }}>
      <Mark kind={kind} className="size-[18px]" surface="var(--card)" />
    </span>
  );
}
