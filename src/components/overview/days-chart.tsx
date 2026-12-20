'use client';

import { useTranslations } from 'next-intl';
import { ChartFrame, Legend } from '@/components/charts/chart-frame';
import { TimeChart } from '@/components/charts/time-chart';
import type { Overview } from '@/lib/api/types';
import { useFormat } from '@/lib/use-format';

export function DaysChart({ overview }: { overview: Overview }) {
  const t = useTranslations('overview.days');
  const tc = useTranslations('charts');
  const format = useFormat();
  const { days } = overview;
  const series = [
    {
      key: 'revenue',
      label: t('revenue'),
      color: 'var(--claim)',
      values: days.map((day) => day.revenue),
      quiet: true,
    },
    {
      key: 'credited',
      label: t('credited'),
      color: 'var(--money)',
      values: days.map((day) => day.credited),
      shape: 'area' as const,
    },
    {
      key: 'spend',
      label: t('spend'),
      color: 'var(--foreground)',
      values: days.map((day) => day.spend),
    },
  ];
  return (
    <ChartFrame
      title={t('title')}
      note={t('note', { currency: format.currency })}
      table={() => ({
        head: [tc('day'), t('spend'), t('credited'), t('revenue'), 'ROAS'],
        rows: days.map((day) => ({
          key: day.day,
          cells: [
            format.weekday(day.day),
            format.money(day.spend),
            format.money(day.credited),
            format.money(day.revenue),
            format.ratio(day.spend ? day.credited / day.spend : null),
          ],
        })),
      })}
    >
      <Legend items={series} />
      <TimeChart
        label={t('title')}
        height={292}
        points={days.map((day) => ({
          key: day.day,
          title: format.weekday(day.day),
          label: format.date(day.day),
        }))}
        series={series}
        format={(value) => format.money(value)}
        axis={format.compact}
        extra={(index) => (
          <p className="mt-1.5 flex justify-between border-t pt-1.5 font-semibold tabular">
            <span className="font-normal text-muted-foreground">ROAS</span>
            {format.ratio(days[index].spend ? days[index].credited / days[index].spend : null)}
          </p>
        )}
      />
    </ChartFrame>
  );
}
