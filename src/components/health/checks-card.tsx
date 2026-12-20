'use client';

import {
  CircleCheckIcon,
  CircleDashedIcon,
  type LucideIcon,
  OctagonAlertIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Stat } from '@/components/states';
import { Card } from '@/components/ui/card';
import type { Check, TrackingHealth } from '@/lib/api/types';
import { useClock } from '@/lib/clock';
import { honestShare } from '@/lib/events';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

type Status = Check['status'];
const SIGN: Record<Status, { icon: LucideIcon; text: string; bar: string }> = {
  ok: { icon: CircleCheckIcon, text: 'text-good', bar: 'bg-good' },
  warn: { icon: TriangleAlertIcon, text: 'text-warning', bar: 'bg-warning' },
  bad: { icon: OctagonAlertIcon, text: 'text-critical', bar: 'bg-critical' },
  none: { icon: CircleDashedIcon, text: 'text-muted-foreground', bar: 'bg-claim' },
};

/** The worst status of all checks, and how many checks have it. */
function verdictOf(checks: readonly Check[]): { status: Status; count: number } {
  for (const status of ['bad', 'warn', 'ok'] as const) {
    const count = checks.filter((check) => check.status === status).length;
    if (count) return { status, count };
  }
  return { status: 'none', count: checks.length };
}

export function ChecksCard({ health }: { health: TrackingHealth }) {
  const t = useTranslations('health');
  const format = useFormat();
  const clock = useClock();
  const { status, count } = verdictOf(health.checks);
  const { icon: Icon, text } = SIGN[status];
  const when = health.lastEventAt ? format.relative(health.lastEventAt, clock) : null;
  return (
    <Card className="overflow-hidden" data-verdict={status}>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 px-4 py-5 sm:px-5">
        <div className="flex min-w-0 items-center gap-4">
          <Icon className={cn('size-9 shrink-0', text)} strokeWidth={1.5} aria-hidden />
          <div className="min-w-0">
            <h2 className="text-lg leading-7 font-semibold text-balance">
              {t(`verdict.${status}`, { count })}
            </h2>
            <p className="text-[13px] leading-5 text-muted-foreground">
              {when ? `${t('verdict.last', { when })}. ` : null}
              {t('verdict.window', { days: health.days })}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:flex">
          <Stat label={t('facts.visits')} value={format.number(health.visits)} />
          <Stat label={t('facts.orders')} value={format.number(health.orders)} />
          <Stat label={t('facts.devices')} value={format.number(health.peopleWithSeveralDevices)} />
          <Stat label={t('facts.waiting')} value={format.number(health.waiting)} />
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-px border-t bg-border md:grid-cols-2 xl:grid-cols-3">
        {health.checks.map((check) => (
          <CheckTile key={check.key} check={check} health={health} when={when} />
        ))}
      </ul>
    </Card>
  );
}

function CheckTile({
  check,
  health,
  when,
}: {
  check: Check;
  health: TrackingHealth;
  when: string | null;
}) {
  const t = useTranslations('health');
  const format = useFormat();
  const { icon: Icon, text, bar } = SIGN[check.status];
  const share = check.value === null ? null : honestShare(check.value);
  const isTime = check.key === 'events_flowing';
  const numbers = {
    server_orders: { count: health.serverOrders, total: health.orders },
    journeys: {
      count: health.ordersWithJourney,
      // Only orders with consent can have a journey, and the share is one of those.
      total: check.value ? Math.round(health.ordersWithJourney / check.value) : health.orders,
    },
    tagged_ads: { count: health.untaggedAdVisits, total: health.visits },
    nothing_rejected: { count: health.rejected, total: health.rejected },
  }[check.key as 'journeys'] ?? { count: 0, total: 0 };
  const trouble = check.status === 'warn' || check.status === 'bad';
  return (
    <li
      data-check={check.key}
      data-status={check.status}
      className="flex min-w-0 flex-col bg-card px-4 py-4 sm:px-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm leading-5 font-semibold">{t(`checks.${check.key}.title`)}</h3>
        <span
          className={cn('flex shrink-0 items-center gap-1 text-xs leading-5 font-medium', text)}
        >
          <Icon className="size-3.5" aria-hidden />
          {t(`status.${check.status}`)}
        </span>
      </div>
      <p className="mt-2 text-xl leading-7 font-semibold tabular">
        {isTime ? (when ?? '–') : format.percent(share, share !== null && share < 1 ? 1 : 0)}
      </p>
      {isTime ? null : (
        <span className="mt-2 block h-1 rounded-full bg-secondary" aria-hidden>
          <span
            className={cn('block h-full rounded-full', bar)}
            style={{ width: `${(share ?? 0) * 100}%` }}
          />
        </span>
      )}
      <p className="mt-2.5 text-[13px] leading-5 text-pretty text-muted-foreground">
        {trouble ? (
          <span className={cn('block text-xs font-medium', text)}>{t('todo')}</span>
        ) : null}
        {check.status === 'none'
          ? t('nothingYet')
          : t(`checks.${check.key}.${trouble ? 'fix' : 'ok'}`, {
              // Two of the texts need the number itself for their plural form.
              count:
                check.key === 'server_orders' || check.key === 'journeys'
                  ? format.number(numbers.count)
                  : numbers.count,
              total: format.number(numbers.total),
            })}
      </p>
    </li>
  );
}
