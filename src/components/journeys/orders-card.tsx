'use client';

import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PathSigns, useChannelName, useRegionName } from '@/components/channel';
import { EmptyState, LoadingBlock, QueryView } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import type { OrderPage } from '@/lib/api/types';
import { byCatalog } from '@/lib/channels';
import { useDebounced } from '@/lib/hooks/use-debounced';
import { ORDERS_PER_PAGE, useOrders } from '@/lib/queries';
import { useOrderDrawer } from '@/lib/url-state';
import { useFormat } from '@/lib/use-format';

/** Every order of the period, found by its number or by a channel on its way. */
export function OrdersCard({ channels }: { channels: readonly string[] }) {
  const t = useTranslations('journeys');
  const name = useChannelName();
  const [search, setSearch] = useState('');
  const [channel, setChannel] = useState('');
  const [page, setPage] = useState(1);
  const typed = useDebounced(search.trim(), 300);
  const query = useOrders({ channel, search: typed, page });
  return (
    <Card>
      <CardHeader
        title={t('listTitle')}
        note={t('listNote')}
        actions={
          <>
            <div className="relative">
              <SearchIcon
                className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={t('search')}
                aria-label={t('search')}
                maxLength={60}
                className="w-40 ps-8"
                data-filter="order-search"
              />
            </div>
            <NativeSelect
              value={channel}
              onChange={(event) => {
                setChannel(event.target.value);
                setPage(1);
              }}
              aria-label={t('channelFilter')}
              className="w-44"
              data-filter="order-channel"
            >
              <option value="">{t('anyChannel')}</option>
              {[...channels].sort(byCatalog).map((key) => (
                <option key={key} value={key}>
                  {name(key)}
                </option>
              ))}
            </NativeSelect>
          </>
        }
      />
      <QueryView query={query} loading={<LoadingBlock rows={8} className="px-4 pb-5 sm:px-5" />}>
        {(result) =>
          result.items.length ? (
            <>
              <OrderTable items={result.items} />
              <Pages page={page} total={result.total} onPage={setPage} />
            </>
          ) : (
            <div className="px-4 pb-5 sm:px-5">
              <EmptyState icon={SearchIcon} title={t('noMatch')} body={t('noMatchBody')} />
            </div>
          )
        }
      </QueryView>
    </Card>
  );
}

const COLUMNS =
  'grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[10.5rem_7.5rem_9rem_minmax(0,1fr)_8rem]';

function OrderTable({ items }: { items: OrderPage['items'] }) {
  const t = useTranslations('journeys');
  const tl = useTranslations('live');
  const format = useFormat();
  const region = useRegionName();
  const { open } = useOrderDrawer();
  return (
    <div className="border-t">
      <div
        aria-hidden
        className={`grid gap-x-4 border-b px-4 py-2 text-xs font-medium text-muted-foreground max-md:hidden sm:px-5 ${COLUMNS}`}
      >
        <span>{t('when')}</span>
        <span>{t('order')}</span>
        <span>{t('region')}</span>
        <span>{t('path')}</span>
        <span className="text-end">{t('amount')}</span>
      </div>
      <ul className="divide-y">
        {items.map((order) => (
          <li key={order.id}>
            <button
              type="button"
              data-order={order.id}
              onClick={() => open(order.id)}
              className={`grid w-full cursor-pointer items-center gap-x-4 gap-y-1.5 px-4 py-2.5 text-start text-sm outline-none hover:bg-secondary/50 focus-visible:bg-secondary/60 sm:px-5 ${COLUMNS}`}
            >
              <span className="truncate text-[13px] text-muted-foreground tabular max-md:order-3">
                {format.dateTime(order.at)}
              </span>
              <span className="truncate text-[13px] font-medium" dir="ltr">
                <bdi>{order.externalId}</bdi>
              </span>
              <span className="truncate text-[13px] text-muted-foreground max-md:hidden">
                {order.region ? region(order.region) : '–'}
              </span>
              <span className="max-md:order-4 max-md:col-span-2">
                <PathSigns path={order.path} />
              </span>
              <span className="text-end font-semibold tabular max-md:order-2">
                {order.isNew ? (
                  <Badge tone="money" className="me-2 font-medium">
                    {tl('first')}
                  </Badge>
                ) : null}
                {format.money(order.revenue)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Pages({
  page,
  total,
  onPage,
}: {
  page: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const t = useTranslations('journeys');
  const format = useFormat();
  const from = (page - 1) * ORDERS_PER_PAGE + 1;
  const to = Math.min(total, page * ORDERS_PER_PAGE);
  return (
    <div className="flex items-center justify-between gap-3 border-t px-4 py-2.5 text-[13px] text-muted-foreground sm:px-5">
      <span className="tabular" data-page={page}>
        {t('page', {
          from: format.number(from),
          to: format.number(to),
          total: format.number(total),
        })}
      </span>
      <span className="flex gap-1.5">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t('previous')}
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeftIcon className="rtl:-scale-x-100" aria-hidden />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t('next')}
          data-action="next-page"
          disabled={to >= total}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRightIcon className="rtl:-scale-x-100" aria-hidden />
        </Button>
      </span>
    </div>
  );
}
