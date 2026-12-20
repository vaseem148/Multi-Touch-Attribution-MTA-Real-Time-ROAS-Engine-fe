'use client';

import { useTranslations } from 'next-intl';
import { BarList } from '@/components/charts/bar-list';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import type { Overview } from '@/lib/api/types';
import { useFormat } from '@/lib/use-format';

/** Every platform counts the same order for itself. Together they sell more than the shop did. */
export function ClaimsCard({ overview }: { overview: Overview }) {
  const t = useTranslations('overview.claims');
  const format = useFormat();
  const { platformOrders, platformRevenue, creditedOrders, kpis, days } = overview;
  const sold = kpis.orders.value ?? 0;
  const revenue = kpis.revenue.value ?? 0;
  const credited = days.reduce((sum, day) => sum + day.credited, 0);
  const ratio = sold ? platformOrders / sold : 0;
  return (
    <Card className="flex flex-col">
      <CardHeader title={t('title')} note={t('note')} />
      <CardContent className="flex flex-1 flex-col gap-6">
        <p className="text-lg leading-7 font-medium text-balance">
          {ratio > 1
            ? t('more', { times: format.ratio(ratio, 1) })
            : t('less', { share: format.percent(ratio) })}
        </p>
        <Group
          title={t('orders')}
          claim={[platformOrders, format.number(platformOrders)]}
          credited={[creditedOrders, format.number(creditedOrders)]}
          sold={[sold, format.number(sold)]}
        />
        <Group
          title={t('revenue')}
          claim={[platformRevenue, format.moneyShort(platformRevenue)]}
          credited={[credited, format.moneyShort(credited)]}
          sold={[revenue, format.moneyShort(revenue)]}
        />
        <p className="mt-auto text-[13px] text-muted-foreground">
          <Link href="/campaigns" className="text-truth-text underline-offset-4 hover:underline">
            {t('link')}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

type Amount = [value: number, text: string];

function Group({
  title,
  claim,
  credited,
  sold,
}: {
  title: string;
  claim: Amount;
  credited: Amount;
  sold: Amount;
}) {
  const t = useTranslations('overview.claims');
  return (
    <div>
      <p className="mb-2.5 eyebrow">{title}</p>
      <BarList
        label={title}
        rows={[
          { key: 'claim', label: t('platforms'), value: claim[0], text: claim[1], outline: true },
          {
            key: 'sold',
            label: t('sold'),
            value: sold[0],
            text: sold[1],
            color: 'var(--foreground)',
          },
          { key: 'credited', label: t('credited'), value: credited[0], text: credited[1] },
        ]}
      />
    </div>
  );
}
