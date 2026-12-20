'use client';

import { niceTicks, tickDigits } from '@/lib/charts/scale';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import type { Cause, WaterfallStep } from '@/lib/waterfall';

/**
 * From the ROAS before to the ROAS now: one floating bar per cause. The axis shows the range that
 * matters and not zero, because every bar is a change.
 */
export function WaterfallChart({
  before,
  after,
  steps,
  names,
  labels,
  label,
  className,
}: {
  before: number;
  after: number;
  steps: readonly WaterfallStep[];
  names: Record<Cause, string>;
  labels: { before: string; after: string };
  label: string;
  className?: string;
}) {
  const format = useFormat();
  const levels = [before, after, ...steps.flatMap((step) => [step.from, step.to])];
  const pad = Math.max(0.05, (Math.max(...levels) - Math.min(...levels)) * 0.06);
  const ticks = niceTicks(Math.max(0, Math.min(...levels) - pad), Math.max(...levels) + pad, 4);
  const [first, last] = [ticks[0], ticks.at(-1) ?? 1];
  const at = (value: number) => ((value - first) / (last - first)) * 100;

  const row =
    'grid grid-cols-[7.5rem_1fr_4rem] items-center gap-x-3 sm:grid-cols-[9.5rem_1fr_4.5rem]';
  const total = (key: string, name: string, value: number) => (
    <li key={key} className={row}>
      <span className="text-sm font-semibold">{name}</span>
      <span dir="ltr" className="relative h-9">
        <Grid ticks={ticks} at={at} />
        <span
          className="absolute inset-y-1 w-[3px] -translate-x-1/2 rounded-full bg-foreground"
          style={{ left: `${at(value)}%` }}
        />
      </span>
      <span className="text-end text-sm font-semibold tabular">{format.ratio(value)}</span>
    </li>
  );

  return (
    <div className={className}>
      <ul aria-label={label}>
        {total('before', labels.before, before)}
        {steps.map((step) => (
          <li key={step.cause} className={row}>
            <span className="text-sm text-muted-foreground">{names[step.cause]}</span>
            <span dir="ltr" className="relative h-9">
              <Grid ticks={ticks} at={at} />
              <span
                className="absolute top-0 h-full w-px bg-axis"
                style={{ left: `${at(step.from)}%`, height: '30%' }}
              />
              <span
                className={cn(
                  'absolute inset-y-2.5 rounded-[3px]',
                  step.value >= 0 ? 'bg-good' : 'bg-critical',
                )}
                style={{
                  left: `${at(Math.min(step.from, step.to))}%`,
                  width: `${Math.max(0.4, at(Math.max(step.from, step.to)) - at(Math.min(step.from, step.to)))}%`,
                }}
              />
              <span
                className="absolute bottom-0 w-px bg-axis"
                style={{ left: `${at(step.to)}%`, height: '30%' }}
              />
            </span>
            <span className="text-end text-sm font-medium tabular">
              {format.signed(step.value, 2)}
            </span>
          </li>
        ))}
        {total('after', labels.after, after)}
      </ul>
      <div className={cn(row, 'mt-0.5')} aria-hidden>
        <span />
        <span dir="ltr" className="relative h-4">
          {ticks.map((tick, index) => (
            <span
              key={tick}
              className={cn(
                'absolute -translate-x-1/2 text-[11px] text-muted-foreground tabular',
                index === 0 && 'translate-x-0',
                index === ticks.length - 1 && '-translate-x-full',
              )}
              style={{ left: `${at(tick)}%` }}
            >
              {format.ratio(tick, tickDigits(ticks))}
            </span>
          ))}
        </span>
        <span />
      </div>
    </div>
  );
}

function Grid({ ticks, at }: { ticks: readonly number[]; at: (value: number) => number }) {
  return (
    <>
      {ticks.map((tick) => (
        <span
          key={tick}
          className="absolute inset-y-0 w-px bg-grid"
          style={{ left: `${at(tick)}%` }}
        />
      ))}
    </>
  );
}
