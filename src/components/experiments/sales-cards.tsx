'use client';

import { useTranslations } from 'next-intl';
import { ChartFrame, Legend } from '@/components/charts/chart-frame';
import { TimeChart } from '@/components/charts/time-chart';
import type { Experiment, ExperimentResult } from '@/lib/api/types';
import { addedUp, pointsOf } from '@/lib/experiments';
import { useFormat } from '@/lib/use-format';

/** Actual against expected revenue, with the days without ads shaded. */
export function SalesCard({ test, result }: { test: Experiment; result: ExperimentResult }) {
  const t = useTranslations('experiments.detail');
  const tc = useTranslations('charts');
  const format = useFormat();
  const points = pointsOf(result.series);
  const start = test.startDay ?? '';
  const end = test.endDay ?? '';
  const first = points.findIndex((point) => point.day !== null && point.day >= start);
  const echo = points.findIndex((point) => point.day !== null && point.day >= end);
  const last = points.length - 1;
  const during = points.map((point) => point.day !== null && point.day >= start);
  const series = [
    {
      key: 'expected',
      label: t('expected'),
      color: 'var(--claim)',
      values: points.map((point) => point.expected),
      dashed: true,
    },
    {
      key: 'actual',
      label: t('actual'),
      color: 'var(--foreground)',
      values: points.map((point) => point.actual),
    },
  ];
  return (
    <ChartFrame
      title={t('chart')}
      note={t('chartNote', { currency: format.currency })}
      footer={
        [
          echo > 0 && echo < last ? t('echo') : null,
          points.some((point) => point.day === null) ? t('gaps') : null,
        ]
          .filter(Boolean)
          .join(' ') || undefined
      }
      table={() => ({
        head: [tc('day'), t('actual'), t('expected'), t('difference')],
        rows: points
          .filter((point) => point.day !== null)
          .map((point) => ({
            key: point.key,
            cells: [
              format.weekday(point.day ?? ''),
              format.money(point.actual),
              format.money(point.expected),
              format.money((point.actual ?? 0) - (point.expected ?? 0), { signed: true }),
            ],
          })),
      })}
    >
      <Legend items={series.map((item) => ({ ...item, shape: item.dashed ? 'dash' : 'line' }))} />
      <TimeChart
        label={t('chart')}
        height={290}
        points={points.map((point) => ({
          key: point.key,
          title: point.day ? format.weekday(point.day) : '',
          label: point.day ? format.date(point.day) : '',
        }))}
        series={series}
        range={{
          low: points.map((point, index) => (during[index] ? point.actual : null)),
          high: points.map((point, index) => (during[index] ? point.expected : null)),
          color: 'var(--truth)',
        }}
        bands={[
          {
            from: Math.max(0, first),
            to: echo > 0 ? echo : last,
            label: t('pause'),
            color: 'var(--truth)',
          },
          ...(echo > 0 && echo < last
            ? [{ from: echo, to: last, label: t('cooldown'), color: 'var(--claim)' }]
            : []),
        ]}
        format={(value) => format.money(value)}
        axis={format.compact}
      />
    </ChartFrame>
  );
}

/** The same difference as a running total, where daily noise cancels out. */
export function AddedCard({ test, result }: { test: Experiment; result: ExperimentResult }) {
  const t = useTranslations('experiments.detail');
  const tc = useTranslations('charts');
  const format = useFormat();
  const days = addedUp(result.series, test.startDay ?? '');
  return (
    <ChartFrame
      title={t('added')}
      note={t('addedNote')}
      table={() => ({
        head: [tc('day'), t('difference')],
        rows: days.map((point) => ({
          key: point.day,
          cells: [format.weekday(point.day), format.money(point.value, { signed: true })],
        })),
      })}
    >
      <TimeChart
        label={t('added')}
        height={290}
        points={days.map((point) => ({
          key: point.day,
          title: format.weekday(point.day),
          label: format.date(point.day),
        }))}
        series={[
          {
            key: 'sum',
            label: t('difference'),
            color: 'var(--truth)',
            values: days.map((point) => point.value),
            shape: 'area',
          },
        ]}
        format={(value) => format.money(value, { signed: true })}
        axis={format.compact}
      />
    </ChartFrame>
  );
}
