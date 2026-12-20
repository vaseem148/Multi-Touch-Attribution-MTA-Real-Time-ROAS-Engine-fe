'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useRegionName } from '@/components/channel';
import { RegionLegend, RegionTiles } from '@/components/figures/region-tiles';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import type { Experiment, ExperimentResult } from '@/lib/api/types';
import { niceTicks } from '@/lib/charts/scale';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

export function MapCard({ test, className }: { test: Experiment; className?: string }) {
  const t = useTranslations('experiments.detail');
  const weights = test.result?.weights;
  return (
    <Card className={className}>
      <CardHeader title={t('map')} note={weights ? t('mapNote') : undefined} />
      <CardContent>
        <RegionTiles paused={test.regions} weights={weights} />
        <RegionLegend weights={Boolean(weights)} className="mt-4" />
      </CardContent>
    </Card>
  );
}

export function NumbersCard({ result }: { result: ExperimentResult }) {
  const t = useTranslations('experiments.detail');
  const format = useFormat();
  return (
    <Card>
      <CardHeader title={t('numbers')} />
      <CardContent>
        <dl className="divide-y text-sm">
          <Line label={t('missing')}>{format.money(result.missingRevenue)}</Line>
          <Line label={t('saved')}>{format.money(result.savedSpend)}</Line>
          <Line label={t('lift')}>
            {t('liftValue', {
              lift: format.change(result.lift, 1),
              low: format.change(result.low),
              high: format.change(result.high),
            })}
          </Line>
          <Line label={t('chance')}>{format.percent(result.pValue)}</Line>
          <Line label={t('fit')}>{format.percent(result.fitError)}</Line>
          <Line label={t('testDays')}>
            {t('testDaysValue', { test: result.testDays, after: result.cooldownDays })}
          </Line>
          <Line label={t('preDays')}>{format.number(result.preDays)}</Line>
        </dl>
      </CardContent>
    </Card>
  );
}

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-wrap justify-between gap-x-6 gap-y-0.5 py-2">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="font-medium tabular">{children}</dd>
  </div>
);

/**
 * The same comparison for every region that kept its ads. If those moved as much as the paused ones,
 * the result would be chance.
 */
export function PlacebosCard({ result }: { result: ExperimentResult }) {
  const t = useTranslations('experiments.detail');
  const region = useRegionName();
  const format = useFormat();
  const moved = Object.entries(result.placebos);
  if (!moved.length) return null;
  const values = [...moved.map(([, value]) => value), result.lift, 0];
  const ticks = niceTicks(Math.min(...values), Math.max(...values), 4);
  const [first, last] = [ticks[0], ticks.at(-1) ?? 1];
  const at = (value: number) => `${((value - first) / (last - first)) * 100}%`;
  const rows = [
    { key: 'paused', label: t('paused'), value: result.lift, own: true },
    ...moved.map(([key, value]) => ({ key, label: region(key), value, own: false })),
  ].sort((a, b) => a.value - b.value);
  return (
    <Card>
      <CardHeader title={t('placebos')} note={t('placebosNote')} />
      <CardContent>
        <ul className="text-[13px]">
          {rows.map((row) => (
            <li
              key={row.key}
              className={cn(
                'grid grid-cols-[8.5rem_1fr_3rem] items-center gap-x-3',
                row.own && 'font-semibold',
              )}
            >
              <span className="truncate">{row.label}</span>
              <span dir="ltr" className="relative block h-6" aria-hidden>
                {ticks.map((tick) => (
                  <span
                    key={tick}
                    className={cn('absolute inset-y-0 w-px', tick === 0 ? 'bg-axis' : 'bg-grid')}
                    style={{ left: at(tick) }}
                  />
                ))}
                <span
                  className={cn(
                    'absolute top-1/2 h-0.5 -translate-y-1/2',
                    row.own ? 'bg-truth' : 'bg-click/60',
                  )}
                  style={{
                    left: at(Math.min(0, row.value)),
                    right: `calc(100% - ${at(Math.max(0, row.value))})`,
                  }}
                />
                <span
                  className={cn(
                    'absolute top-1/2 -translate-1/2 rounded-full ring-2 ring-card',
                    row.own ? 'size-3 bg-truth' : 'size-2 bg-click',
                  )}
                  style={{ left: at(row.value) }}
                />
              </span>
              <span className="text-end tabular">{format.change(row.value)}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
