'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { DataTable, type TableData, useChartView } from '@/components/charts/chart-frame';
import { type Column, ColumnChart } from '@/components/charts/column-chart';
import { Card, CardHeader } from '@/components/ui/card';
import type { Journeys } from '@/lib/api/types';
import { isAfterWeek, isSeveral, shareWhere } from '@/lib/journeys';
import { useFormat } from '@/lib/use-format';

const QUIET = 'var(--ch-di)';

/** How long people take to decide, in visits and in days. The gold columns are the stated share. */
export function DecideCard({ journeys }: { journeys: Journeys }) {
  const t = useTranslations('journeys');
  const tc = useTranslations('common');
  const format = useFormat();
  const { view, toggle } = useChartView();
  const dayName = (key: string) =>
    t.has(`bucketDays.${key as '0-1'}`) ? t(`bucketDays.${key as '0-1'}`) : key;

  const columns = (
    buckets: Journeys['visits'],
    name: (key: string) => string,
    meant: (key: string) => boolean,
  ): Column[] =>
    buckets.map((bucket) => ({
      key: bucket.key,
      label: name(bucket.key),
      value: bucket.orders,
      text: format.number(bucket.orders),
      color: meant(bucket.key) ? undefined : QUIET,
    }));
  const table = (
    head: string,
    buckets: Journeys['visits'],
    name: (key: string) => string,
  ): TableData => ({
    head: [head, t('ordersHead'), t('shareHead'), t('revenueHead')],
    rows: buckets.map((bucket) => ({
      key: bucket.key,
      cells: [
        name(bucket.key),
        format.number(bucket.orders),
        format.percent(journeys.orders ? bucket.orders / journeys.orders : null),
        format.money(bucket.revenue),
      ],
    })),
  });
  const visitName = (key: string) =>
    key.endsWith('+')
      ? t('orMore', { count: format.number(Number.parseInt(key, 10)) })
      : format.number(Number(key));

  return (
    <Card>
      <CardHeader
        title={t('decideTitle')}
        note={t('decideNote', {
          count: journeys.orders,
          period: tc('period', format.period(journeys.period)),
        })}
        actions={toggle}
      />
      <div className="grid grid-cols-1 border-t max-xl:divide-y xl:grid-cols-2 xl:divide-x">
        <Half
          value={format.percent(shareWhere(journeys.visits, isSeveral))}
          title={t('several')}
          hint={t('severalHint')}
        >
          {view === 'chart' ? (
            <ColumnChart
              label={t('visitsTitle')}
              columns={columns(journeys.visits, visitName, isSeveral)}
            />
          ) : (
            <DataTable data={table(t('visitsHead'), journeys.visits, visitName)} />
          )}
        </Half>
        <Half
          value={format.percent(shareWhere(journeys.days, isAfterWeek))}
          title={t('week')}
          hint={t('weekHint')}
        >
          {view === 'chart' ? (
            <ColumnChart
              label={t('daysTitle')}
              columns={columns(journeys.days, dayName, isAfterWeek)}
            />
          ) : (
            <DataTable data={table(t('daysHead'), journeys.days, dayName)} />
          )}
        </Half>
      </div>
    </Card>
  );
}

function Half({
  value,
  title,
  hint,
  children,
}: {
  value: string;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 items-end gap-x-6 gap-y-4 p-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:p-5">
      <div className="self-start">
        <p className="text-[40px] leading-11 font-semibold ltr:tracking-tight">{value}</p>
        <p className="mt-1 text-sm leading-5 font-medium text-pretty">{title}</p>
        <p className="mt-1 text-[13px] leading-5 text-pretty text-muted-foreground">{hint}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
