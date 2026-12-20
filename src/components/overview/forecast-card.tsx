'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import type { Overview } from '@/lib/api/types';
import { niceTicks, tickDigits } from '@/lib/charts/scale';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';

/**
 * People buy days after they see an ad, so the ROAS of recent days still grows. Shows what has
 * arrived, what is expected in the end, and how sure that is.
 */
export function ForecastCard({ overview }: { overview: Overview }) {
  const t = useTranslations('overview.forecast');
  const format = useFormat();
  const { workspace } = useWorkspace();
  const { forecast } = overview;
  const now = forecast?.roasNow ?? null;
  const mature = forecast?.roasMature ?? null;
  return (
    <Card className="flex flex-col">
      <CardHeader title={t('title')} note={t('note')} />
      <CardContent className="flex flex-1 flex-col">
        {forecast && now !== null && mature !== null ? (
          <>
            <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
              <div>
                <p className="text-[13px] text-muted-foreground">{t('mature')}</p>
                <p className="text-[44px] leading-[3.25rem] font-semibold text-money-text ltr:tracking-tight">
                  {format.ratio(mature)}
                </p>
              </div>
              <div className="pb-1.5">
                <p className="text-[13px] text-muted-foreground">{t('now')}</p>
                <p className="text-xl leading-8 font-semibold">{format.ratio(now)}</p>
              </div>
            </div>
            <Range
              now={now}
              mature={mature}
              low={forecast.low}
              high={forecast.high}
              target={workspace.targetRoas}
            />
            <dl className="mt-auto grid gap-1.5 pt-5 text-[13px] leading-5">
              {forecast.low !== null && forecast.high !== null ? (
                <Line
                  label={t('range')}
                  value={t('rangeValue', {
                    low: format.ratio(forecast.low),
                    high: format.ratio(forecast.high),
                  })}
                />
              ) : null}
              <Line label={t('arrived')} value={format.percent(forecast.complete)} />
              <Line label={t('target')} value={format.ratio(workspace.targetRoas)} />
            </dl>
            <p className="mt-3 border-t pt-3 text-[13px] leading-5 text-pretty text-muted-foreground">
              {t('basis')}
            </p>
          </>
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">{t('none')}</p>
        )}
      </CardContent>
    </Card>
  );
}

const Line = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-4">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="font-medium tabular">{value}</dd>
  </div>
);

function Range({
  now,
  mature,
  low,
  high,
  target,
}: {
  now: number;
  mature: number;
  low: number | null;
  high: number | null;
  target: number;
}) {
  const t = useTranslations('overview.forecast');
  const format = useFormat();
  const values = [now, mature, low ?? now, high ?? mature, target];
  const ticks = niceTicks(Math.max(0, Math.min(...values) - 0.25), Math.max(...values) + 0.25, 4);
  const [first, last] = [ticks[0], ticks.at(-1) ?? 1];
  const at = (value: number) => `${((value - first) / (last - first)) * 100}%`;
  return (
    <div dir="ltr" className="mt-5" aria-hidden>
      <div className="relative h-16">
        {ticks.map((tick) => (
          <span key={tick} className="absolute inset-y-0 w-px bg-grid" style={{ left: at(tick) }} />
        ))}
        <span
          className="absolute inset-y-0 border-s-[1.5px] border-dashed border-muted-foreground"
          style={{ left: at(target) }}
        >
          <span className="absolute -top-0.5 left-1.5 text-[11px] leading-4 whitespace-nowrap text-muted-foreground">
            {t('target')}
          </span>
        </span>
        {low !== null && high !== null ? (
          <span
            className="absolute top-9 h-2.5 -translate-y-1/2 rounded-full bg-money/25"
            style={{ left: at(low), right: `calc(100% - ${at(high)})` }}
          />
        ) : null}
        <span
          className="absolute top-9 h-0.5 -translate-y-1/2 bg-money"
          style={{ left: at(now), right: `calc(100% - ${at(mature)})` }}
        />
        <span
          className="absolute top-9 size-3 -translate-1/2 rounded-full border-2 border-money bg-card"
          style={{ left: at(now) }}
        />
        <span
          className="absolute top-9 size-4 -translate-1/2 rounded-full bg-money ring-2 ring-card"
          style={{ left: at(mature) }}
        />
      </div>
      <div className="relative h-5">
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
            {format.ratio(tick, tickDigits(ticks))}
          </span>
        ))}
      </div>
    </div>
  );
}
