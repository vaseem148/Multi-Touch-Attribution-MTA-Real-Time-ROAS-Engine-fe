'use client';

import { useTranslations } from 'next-intl';
import { ChannelSign, useChannelName, useRegionName } from '@/components/channel';
import { CreditExplorer } from '@/components/figures/credit-figure';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogDescription, DialogTitle, SheetContent } from '@/components/ui/dialog';
import type { Order } from '@/lib/api/types';
import { type CreditStep, modelsOf } from '@/lib/credit';
import { useOrder } from '@/lib/queries';
import { useOrderDrawer } from '@/lib/url-state';
import { useFilters } from '@/lib/use-filters';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

const stepsOf = (order: Order): CreditStep[] =>
  order.touches.map((touch, index) => ({ key: `${order.id}-${index}`, ...touch }));

/** One order from any page: `?order=` opens it. */
export function OrderDrawer() {
  const t = useTranslations('order');
  const { orderId, close } = useOrderDrawer();
  const query = useOrder(orderId);
  const order = query.data;
  return (
    <Dialog open={orderId !== null} onOpenChange={(open) => !open && close()}>
      <SheetContent
        className="max-w-3xl scrollbar-thin overflow-y-auto"
        data-drawer={order ? 'ready' : 'loading'}
      >
        {order ? (
          <OrderDetail order={order} />
        ) : (
          <div className="grid gap-6 p-5 sm:p-7">
            <DialogTitle>{t('loading')}</DialogTitle>
            <DialogDescription className="sr-only">{t('loading')}</DialogDescription>
            {query.isError ? (
              <ErrorState error={query.error} onRetry={() => void query.refetch()} />
            ) : (
              <LoadingBlock rows={8} />
            )}
          </div>
        )}
      </SheetContent>
    </Dialog>
  );
}

function OrderDetail({ order }: { order: Order }) {
  const t = useTranslations('order');
  const format = useFormat();
  const region = useRegionName();
  const { model } = useFilters();
  const steps = stepsOf(order);
  return (
    <div className="grid grid-cols-1 gap-7 p-5 sm:p-7">
      <header className="pe-8">
        <p className="eyebrow" dir="ltr">
          <bdi>{order.externalId}</bdi>
        </p>
        <DialogTitle className="mt-1 text-2xl ltr:tracking-tight">
          {format.money(order.revenue)}
        </DialogTitle>
        <DialogDescription className="mt-1">
          {[format.dateTime(order.at), order.region ? region(order.region) : null]
            .filter(Boolean)
            .join(' · ')}
        </DialogDescription>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge tone={order.isNew ? 'money' : 'neutral'}>
            {order.isNew ? t('new') : t('returning', { count: order.earlierOrders })}
          </Badge>
          {order.devices > 0 ? <Badge>{t('devices', { count: order.devices })}</Badge> : null}
          {order.refunded > 0 ? (
            <Badge tone="warning">{t('refunded', { amount: format.money(order.refunded) })}</Badge>
          ) : null}
          {order.consent ? null : <Badge tone="outline">{t('noConsent')}</Badge>}
        </div>
      </header>
      {steps.length ? (
        <>
          <section aria-label={t('credit')}>
            <CreditExplorer steps={steps} total={order.revenue} start={model} />
          </section>
          <AllModels steps={steps} total={order.revenue} />
        </>
      ) : (
        <EmptyState
          title={t('emptyTitle')}
          body={order.consent ? t('emptyBody') : t('emptyConsent')}
        />
      )}
    </div>
  );
}

/** Every number behind the figure: visits down, models across. */
function AllModels({ steps, total }: { steps: CreditStep[]; total: number }) {
  const t = useTranslations('order');
  const tm = useTranslations('models.name');
  const name = useChannelName();
  const region = useRegionName();
  const format = useFormat();
  const models = modelsOf(steps);
  return (
    <section>
      <h3 className="text-[15px] font-semibold">{t('visits')}</h3>
      <p className="mt-0.5 text-[13px] text-muted-foreground">{t('visitsNote')}</p>
      <div
        className="mt-3 scrollbar-thin overflow-x-auto rounded-lg border"
        tabIndex={0}
        role="region"
        aria-label={t('visits')}
      >
        <table className="w-full text-xs">
          <thead className="bg-secondary/70 text-secondary-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 text-start font-medium">
                {t('visit')}
              </th>
              {models.map((model) => (
                <th
                  key={model}
                  scope="col"
                  className={cn(
                    'px-2.5 py-2 text-end font-medium whitespace-nowrap',
                    model === 'calibrated' && 'text-truth-text',
                  )}
                >
                  {tm(model)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {steps.map((step) => (
              <tr key={step.key}>
                <th scope="row" className="px-3 py-2 text-start font-normal">
                  <span className="flex items-start gap-2">
                    <ChannelSign channel={step.channel} className="mt-px" />
                    <span className="min-w-40">
                      <span className="block font-medium">{name(step.channel)}</span>
                      {step.campaign ? (
                        <span className="block raw-text text-muted-foreground">
                          {step.campaign}
                        </span>
                      ) : null}
                      <span className="block text-muted-foreground">
                        {[format.dateTime(step.at), step.region ? region(step.region) : null]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                  </span>
                </th>
                {models.map((model) => {
                  const value = step.credit[model] ?? 0;
                  return (
                    <td
                      key={model}
                      className={cn(
                        'px-2.5 py-2 text-end align-top whitespace-nowrap tabular',
                        value < 0.5 && 'text-muted-foreground/70',
                      )}
                    >
                      {format.number(value)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {t('sum', { total: format.money(total) })}
      </p>
    </section>
  );
}
