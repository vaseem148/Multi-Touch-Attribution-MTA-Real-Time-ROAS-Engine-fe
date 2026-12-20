'use client';

import { RadioIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ChannelLabel, PathSigns, useRegionName } from '@/components/channel';
import { BarList } from '@/components/charts/bar-list';
import { CreditRiver } from '@/components/figures/river';
import { Kpi } from '@/components/kpi';
import { EmptyState, PageHeader, QueryView } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from '@/i18n/navigation';
import type { Live } from '@/lib/api/types';
import { channelColor } from '@/lib/channels';
import { useClock } from '@/lib/clock';
import { useFresh } from '@/lib/hooks/use-fresh';
import { useLive } from '@/lib/queries';
import { useOrderDrawer } from '@/lib/url-state';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { ClockPanel } from './clock-panel';

export function LiveView() {
  const t = useTranslations('live');
  const query = useLive();
  return (
    <>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <QueryView query={query} loading={<LiveSkeleton />}>
        {(live) => {
          const empty = !live.orders.length && !live.today.visits && !live.yesterday.visits;
          return empty ? (
            <EmptyState
              icon={RadioIcon}
              title={t('emptyTitle')}
              body={t('emptyBody')}
              action={
                <Button asChild>
                  <Link href="/health">{t('emptyAction')}</Link>
                </Button>
              }
            />
          ) : (
            <LivePage live={live} />
          );
        }}
      </QueryView>
    </>
  );
}

function LiveSkeleton() {
  return (
    <div className="grid gap-4" aria-busy="true">
      <Skeleton className="h-34 rounded-xl" />
      <Skeleton className="h-[35rem] rounded-xl" />
    </div>
  );
}

function LivePage({ live }: { live: Live }) {
  const t = useTranslations('live');
  const format = useFormat();
  const { open } = useOrderDrawer();
  const { today, yesterday } = live;
  const before = (value: string) => t('yesterday', { value });
  const channels = Object.entries(live.visitsByChannel)
    .filter(([, visits]) => visits > 0)
    .sort(([, a], [, b]) => b - a);

  return (
    <div className="grid grid-cols-1 gap-4">
      <Card className="grid grid-cols-2 gap-px overflow-hidden bg-border xl:grid-cols-[1.5fr_repeat(4,1fr)] [&>*]:bg-card [&>*]:p-4 sm:[&>*]:px-5">
        <ClockPanel className="max-xl:col-span-2" />
        <Kpi
          label={t('revenue')}
          value={format.money(today.revenue)}
          now={today.revenue}
          previous={yesterday.revenue}
          hint={before(format.money(yesterday.revenue))}
        />
        <Kpi
          label={t('orders')}
          value={format.number(today.orders)}
          now={today.orders}
          previous={yesterday.orders}
          hint={before(format.number(yesterday.orders))}
        />
        <Kpi
          label={t('visits')}
          value={format.number(today.visits)}
          now={today.visits}
          previous={yesterday.visits}
          hint={before(format.number(yesterday.visits))}
        />
        <Kpi
          label={t('spend')}
          value={format.money(today.spend)}
          now={today.spend}
          previous={yesterday.spend}
          good="neither"
          hint={before(format.money(yesterday.spend))}
        />
      </Card>

      <Card>
        <CardHeader title={t('river')} note={t('riverNote')} />
        <CardContent>
          <CreditRiver visits={live.visitsByChannel} orders={live.orders} onOpen={open} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1fr_22rem]">
        <Card>
          <CardHeader title={t('newest')} note={t('newestNote')} />
          <NewestOrders orders={live.orders} onOpen={open} />
        </Card>
        <Card>
          <CardHeader title={t('channels')} />
          <CardContent>
            {channels.length ? (
              <BarList
                label={t('channels')}
                size="sm"
                rows={channels.map(([channel, visits]) => ({
                  key: channel,
                  label: <ChannelLabel channel={channel} />,
                  value: visits,
                  text: format.number(visits),
                  color: channelColor(channel),
                }))}
              />
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">{t('quiet')}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function NewestOrders({
  orders,
  onOpen,
}: {
  orders: Live['orders'];
  onOpen: (id: number) => void;
}) {
  const t = useTranslations('live');
  const format = useFormat();
  const region = useRegionName();
  const clock = useClock();
  const fresh = useFresh(orders.map((order) => order.id));
  return (
    <ul className="divide-y border-t">
      {orders.map((order) => (
        <li key={order.id}>
          <button
            type="button"
            onClick={() => onOpen(order.id)}
            data-order={order.id}
            className={cn(
              'grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-4 py-2.5 text-start text-sm outline-none hover:bg-secondary/50 focus-visible:bg-secondary/60 sm:grid-cols-[7.5rem_minmax(0,1fr)_10rem_6rem] sm:px-5',
              fresh.has(order.id) && 'animate-flash',
            )}
          >
            <span className="text-xs text-muted-foreground tabular">
              {format.relative(order.at, clock)}
            </span>
            <span className="max-sm:order-3 max-sm:col-span-2">
              <PathSigns path={order.path} winner={order.winner} />
            </span>
            <span className="flex items-center gap-2 truncate text-[13px] text-muted-foreground max-sm:order-4 max-sm:col-span-2 max-sm:hidden">
              <span className="truncate">{order.region ? region(order.region) : '–'}</span>
              {order.isNew ? <Badge tone="money">{t('first')}</Badge> : null}
            </span>
            <span className="text-end font-semibold tabular">
              {order.isNew ? (
                <Badge tone="money" className="me-2 font-medium sm:hidden">
                  {t('first')}
                </Badge>
              ) : null}
              {format.money(order.revenue)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
