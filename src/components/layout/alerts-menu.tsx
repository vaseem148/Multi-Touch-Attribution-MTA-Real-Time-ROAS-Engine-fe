'use client';

import {
  BellIcon,
  BotIcon,
  CheckCheckIcon,
  type LucideIcon,
  RadioTowerIcon,
  TagIcon,
  TrendingDownIcon,
  TrendingUpIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useChannelName } from '@/components/channel';
import { EmptyState, QueryView } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/dropdown-menu';
import { Link, useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api/client';
import type { Alert, AlertKind } from '@/lib/api/types';
import { isChannel } from '@/lib/channels';
import { useCalmClock } from '@/lib/clock';
import { useAlerts, useWsMutation } from '@/lib/queries';
import { useRealtimeEvent } from '@/lib/realtime';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';

export const ALERT_ICONS: Record<AlertKind, LucideIcon> = {
  tracking_gap: RadioTowerIcon,
  spend_spike: TrendingUpIcon,
  roas_drop: TrendingDownIcon,
  bot_traffic: BotIcon,
  utm_missing: TagIcon,
};

/** Where to look next. */
const PAGES: Record<AlertKind, '/health' | '/campaigns'> = {
  tracking_gap: '/health',
  spend_spike: '/campaigns',
  roas_drop: '/campaigns',
  bot_traffic: '/campaigns',
  utm_missing: '/health',
};

const isKind = (kind: string): kind is AlertKind => Object.hasOwn(ALERT_ICONS, kind);

/** Title and details of an alert in the reader's language. */
export function useAlertText() {
  const t = useTranslations('alerts');
  const name = useChannelName();
  const format = useFormat();
  return (alert: Pick<Alert, 'kind' | 'subject' | 'data'>) => {
    const read = (key: string) => Number(alert.data[key] ?? 0);
    const subject = isChannel(alert.subject) ? name(alert.subject) : alert.subject;
    switch (alert.kind) {
      case 'tracking_gap':
        return {
          title: t('tracking_gap.title'),
          body: t('tracking_gap.body', {
            hours: read('hours'),
            visits: format.number(read('visits')),
            usual: format.number(read('usualVisits')),
            orders: read('orders'),
          }),
        };
      case 'spend_spike':
        return {
          title: t('spend_spike.title', { subject }),
          body: t('spend_spike.body', {
            hours: read('hours'),
            spend: format.money(read('spend')),
            usual: format.money(read('usualSpend')),
          }),
        };
      case 'roas_drop':
        return {
          title: t('roas_drop.title', { subject }),
          body: t('roas_drop.body', {
            roas: format.ratio(read('roas')),
            usual: format.ratio(read('usualRoas')),
          }),
        };
      case 'bot_traffic':
        return {
          title: t('bot_traffic.title', { subject }),
          body: t('bot_traffic.body', {
            visits: format.number(read('visits')),
            usual: format.number(read('usualVisits')),
            rate: format.percent(read('engagedRate')),
          }),
        };
      case 'utm_missing':
        return {
          title: t('utm_missing.title'),
          body: t('utm_missing.body', {
            visits: read('visits'),
            share: format.percent(read('share')),
          }),
        };
    }
  };
}

function AlertItem({ alert, onNavigate }: { alert: Alert; onNavigate: () => void }) {
  const t = useTranslations('alerts');
  const format = useFormat();
  const clock = useCalmClock();
  const { canEdit } = useWorkspace();
  const text = useAlertText()(alert);
  const Icon = ALERT_ICONS[alert.kind];
  const read = useWsMutation(() => api(`/alerts/${alert.id}/read`, { method: 'POST' }), ['alerts']);
  const unread = !alert.readAt;
  return (
    <li data-alert={alert.kind} className="relative flex gap-3 py-3">
      <span
        className={cn(
          'mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border',
          alert.severity === 'critical'
            ? 'border-critical/30 bg-critical/10 text-critical'
            : 'border-warning/30 bg-warning/10 text-warning',
        )}
      >
        <Icon className="size-3.5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm leading-5', unread ? 'font-semibold' : 'text-muted-foreground')}>
          <span className="raw-text">{text.title}</span>
          {unread ? (
            <span className="ms-2 inline-block size-1.5 rounded-full bg-money align-middle">
              <span className="sr-only">{t('unread')}</span>
            </span>
          ) : null}
        </p>
        <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{text.body}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <Badge tone={alert.severity === 'critical' ? 'critical' : 'warning'}>
            {t(`severity.${alert.severity}`)}
          </Badge>
          <time dateTime={alert.at} title={format.dateTime(alert.at)}>
            {format.relative(alert.at, clock)}
          </time>
          <Link
            href={PAGES[alert.kind]}
            className="text-truth-text underline-offset-4 hover:underline"
            onClick={() => {
              if (unread && canEdit) read.mutate(undefined);
              onNavigate();
            }}
          >
            {t(`open.${alert.kind}`)}
          </Link>
          {unread && canEdit ? (
            <button
              type="button"
              className="cursor-pointer underline-offset-4 hover:text-foreground hover:underline"
              onClick={() => read.mutate(undefined)}
            >
              {t('markRead')}
            </button>
          ) : null}
        </div>
      </div>
    </li>
  );
}

/** Bell with the unread count. New alerts arrive over the socket and also pop up as a toast. */
export function AlertsMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations('alerts');
  const router = useRouter();
  const { workspaceId, canEdit } = useWorkspace();
  const alertText = useAlertText();
  const query = useAlerts();
  const unread = query.data?.unread ?? 0;
  const readAll = useWsMutation(
    () => api(`/workspaces/${workspaceId}/alerts/read`, { method: 'POST' }),
    ['alerts'],
  );
  useRealtimeEvent((event) => {
    if (event.type !== 'alert.created' || typeof event.kind !== 'string' || !isKind(event.kind))
      return;
    const kind = event.kind;
    const text = alertText({
      kind,
      subject: String(event.subject ?? ''),
      data: (event.data ?? {}) as Alert['data'],
    });
    toast.warning(text.title, {
      description: text.body,
      action: { label: t('show'), onClick: () => router.push(PAGES[kind]) },
    });
  });
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          data-unread={unread}
          aria-label={t('bell', { count: unread })}
        >
          <BellIcon aria-hidden />
          {unread ? (
            <span className="absolute end-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-money-strong px-1 text-[10px] leading-none font-bold text-money-ink tabular">
              {unread > 99 ? '99+' : unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(26rem,calc(100vw-1rem))] p-0">
        <div className="flex min-h-12 items-center justify-between gap-3 border-b px-4 py-2">
          <p className="text-sm font-semibold">{t('title')}</p>
          {unread && canEdit ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={readAll.isPending}
              onClick={() => readAll.mutate(undefined)}
            >
              <CheckCheckIcon aria-hidden />
              {t('markAllRead')}
            </Button>
          ) : null}
        </div>
        <div className="max-h-[min(30rem,70dvh)] scrollbar-thin overflow-y-auto px-4">
          <QueryView query={query}>
            {(data) =>
              data.items.length ? (
                <ul className="divide-y">
                  {data.items.map((alert) => (
                    <AlertItem
                      key={alert.id}
                      alert={alert}
                      onNavigate={() => onOpenChange(false)}
                    />
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={BellIcon}
                  className="my-4 border-0"
                  title={t('empty')}
                  body={t('emptyBody')}
                />
              )
            }
          </QueryView>
        </div>
      </PopoverContent>
    </Popover>
  );
}
