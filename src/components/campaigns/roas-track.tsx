'use client';

import { ChevronRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Mark } from '@/components/charts/marks';
import type { PerformanceRow } from '@/lib/api/types';
import { areaPath, linearScale, linePath } from '@/lib/charts/scale';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

const share = (value: number, ticks: readonly number[]) =>
  Math.min(1, Math.max(0, value / (ticks.at(-1) || 1)));
const at = (value: number, ticks: readonly number[]) => `${share(value, ticks) * 100}%`;

/**
 * One row of a dot plot inside the table. Every row has the same axis, so the target runs through
 * all of them as one line, and the distance from the disc to the square is what the platform claims
 * too much. Fills its positioned parent.
 */
export function RoasTrack({
  row,
  ticks,
  target,
}: {
  row: Pick<PerformanceRow, 'roas' | 'platformRoas'>;
  ticks: readonly number[];
  target: number;
}) {
  const t = useTranslations('campaigns.track');
  const format = useFormat();
  const { roas, platformRoas: claim } = row;
  const last = ticks.at(-1) ?? 1;
  const text =
    roas === null
      ? null
      : claim === null
        ? t('one', { roas: format.ratio(roas), target: format.ratio(target) })
        : t('both', {
            roas: format.ratio(roas),
            claim: format.ratio(claim),
            target: format.ratio(target),
          });
  return (
    <span dir="ltr" className="absolute inset-x-3 inset-y-0 block">
      {ticks.map((tick) => (
        <span
          key={tick}
          aria-hidden
          className={cn('absolute inset-y-0 w-px', tick === 0 ? 'bg-axis' : 'bg-grid')}
          style={{ left: at(tick, ticks) }}
        />
      ))}
      <span
        aria-hidden
        className="absolute inset-y-0 border-s-[1.5px] border-dashed border-muted-foreground/80"
        style={{ left: at(target, ticks) }}
      />
      {roas !== null && claim !== null ? (
        <span
          aria-hidden
          className="absolute top-1/2 h-[3px] -translate-y-1/2 bg-claim/30"
          style={{
            left: at(Math.min(roas, claim), ticks),
            right: `calc(100% - ${at(Math.max(roas, claim), ticks)})`,
          }}
        />
      ) : null}
      {claim !== null ? <Spot kind="claim" left={at(claim, ticks)} beyond={claim > last} /> : null}
      {roas !== null ? <Spot kind="money" left={at(roas, ticks)} beyond={roas > last} /> : null}
      {text ? <span className="sr-only">{text}</span> : null}
    </span>
  );
}

function Spot({ kind, left, beyond }: { kind: 'money' | 'claim'; left: string; beyond: boolean }) {
  return (
    <span
      aria-hidden
      className="absolute top-1/2 flex -translate-1/2 items-center transition-[left] duration-500"
      style={{ left }}
    >
      <Mark kind={kind} className="size-[18px]" surface="var(--card)" />
      {beyond ? (
        <ChevronRightIcon className="absolute -end-2.5 size-3 text-muted-foreground" />
      ) : null}
    </span>
  );
}

/** The numbers of the shared axis, for the head of the column. */
export function RoasAxis({ ticks }: { ticks: readonly number[] }) {
  const format = useFormat();
  const whole = ticks.every((tick) => Number.isInteger(tick));
  return (
    <span dir="ltr" aria-hidden className="relative mx-3 block h-4">
      {ticks.map((tick, index) => (
        <span
          key={tick}
          className={cn(
            'absolute bottom-0 -translate-x-1/2 text-[11px] leading-4 font-normal tabular',
            index === 0 && '-translate-x-[3px]',
          )}
          style={{ left: at(tick, ticks) }}
        >
          {format.ratio(tick, whole ? 0 : 1)}
        </span>
      ))}
    </span>
  );
}

const WIDTH = 120;
const HEIGHT = 28;

/** Credited revenue and spend per day on one scale. The sums are printed in the same row. */
export function Trend({
  revenue,
  spend,
}: {
  revenue: readonly number[];
  spend: readonly number[];
}) {
  const most = Math.max(...revenue, ...spend, 0);
  if (revenue.length < 2 || most <= 0) return <span className="block h-7" />;
  const x = linearScale([0, revenue.length - 1], [1, WIDTH - 1]);
  const y = linearScale([0, most], [HEIGHT - 2, 2]);
  const line = (values: readonly number[]) =>
    values.map((value, index) => ({ x: x(index), y: y(Math.max(0, value)) }));
  const credited = line(revenue);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="block h-7 w-full"
      preserveAspectRatio="none"
      aria-hidden
    >
      <path
        d={areaPath(
          credited,
          credited.map((point) => ({ x: point.x, y: HEIGHT - 2 })),
        )}
        fill="var(--money)"
        opacity={0.16}
      />
      <path
        d={linePath(credited)}
        fill="none"
        stroke="var(--money)"
        strokeWidth={1.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {spend.some((value) => value > 0) ? (
        <path
          d={linePath(line(spend))}
          fill="none"
          stroke="var(--foreground)"
          strokeWidth={1.25}
          strokeLinejoin="round"
          opacity={0.75}
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
    </svg>
  );
}
