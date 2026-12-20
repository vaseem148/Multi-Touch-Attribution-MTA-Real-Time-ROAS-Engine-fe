'use client';

import { useTranslations } from 'next-intl';
import { Kpi } from '@/components/kpi';
import { NewShop } from '@/components/new-shop';
import { PageHeader, QueryView } from '@/components/states';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { KpiKey, Overview } from '@/lib/api/types';
import { useExplain, useMaturity, useOverview } from '@/lib/queries';
import { type Format, useFormat } from '@/lib/use-format';
import { ClaimsCard } from './claims-card';
import { DaysChart } from './days-chart';
import { ExplainCard } from './explain-card';
import { ForecastCard } from './forecast-card';
import { BacktestCard, CurvesCard } from './maturity-cards';

export function OverviewView() {
  const t = useTranslations('overview');
  const tc = useTranslations('common');
  const format = useFormat();
  const query = useOverview();
  const explain = useExplain();
  const maturity = useMaturity();
  const data = query.data;
  const empty = data && !data.kpis.orders.value && !data.kpis.spend.value;
  return (
    <>
      <PageHeader
        title={t('title')}
        subtitle={
          data && !empty
            ? t('subtitle', {
                period: tc('period', format.period(data.period)),
                previous: tc('period', format.period(data.previous)),
              })
            : t('intro')
        }
      />
      <QueryView query={query} loading={<OverviewSkeleton />}>
        {(overview) =>
          empty ? (
            <NewShop title={t('emptyTitle')} body={t('emptyBody')} />
          ) : (
            <div className="grid grid-cols-1 gap-4">
              <KpiGrid overview={overview} />
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.75fr_1fr]">
                <DaysChart overview={overview} />
                <ForecastCard overview={overview} />
              </div>
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <ClaimsCard overview={overview} />
                <ExplainCard query={explain} />
              </div>
              <QueryView
                query={maturity}
                loading={<Skeleton className="h-96 rounded-xl" aria-busy="true" />}
              >
                {(report) => (
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    <CurvesCard maturity={report} />
                    <BacktestCard maturity={report} />
                  </div>
                )}
              </QueryView>
            </div>
          )
        }
      </QueryView>
    </>
  );
}

function OverviewSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4" aria-busy="true">
      <Skeleton className="h-60 rounded-xl" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.75fr_1fr]">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  );
}

const KPIS: readonly {
  key: KpiKey;
  good: 'up' | 'down' | 'neither';
  text: (value: number | null, format: Format) => string;
}[] = [
  { key: 'roas', good: 'up', text: (value, format) => format.ratio(value) },
  { key: 'revenue', good: 'up', text: (value, format) => format.money(value) },
  { key: 'spend', good: 'neither', text: (value, format) => format.money(value) },
  { key: 'orders', good: 'up', text: (value, format) => format.number(value) },
  { key: 'costPerNewOrder', good: 'down', text: (value, format) => format.money(value) },
  { key: 'orderValue', good: 'up', text: (value, format) => format.money(value) },
  { key: 'mer', good: 'up', text: (value, format) => format.ratio(value) },
  { key: 'refunds', good: 'down', text: (value, format) => format.money(value) },
];

function KpiGrid({ overview }: { overview: Overview }) {
  const t = useTranslations('overview');
  const format = useFormat();
  return (
    <Card className="grid grid-cols-2 gap-px overflow-hidden bg-border lg:grid-cols-4">
      {KPIS.map(({ key, good, text }) => {
        const { value, previous } = overview.kpis[key];
        return (
          <Kpi
            key={key}
            className="bg-card px-4 py-3.5 sm:px-5 sm:py-4"
            label={<span title={t(`kpi.${key}.hint`)}>{t(`kpi.${key}.label`)}</span>}
            value={text(value, format)}
            now={value}
            previous={previous}
            good={good}
            hint={previous === null ? null : t('before', { value: text(previous, format) })}
          />
        );
      })}
    </Card>
  );
}
