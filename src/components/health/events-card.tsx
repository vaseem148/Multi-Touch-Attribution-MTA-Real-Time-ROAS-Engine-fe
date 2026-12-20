'use client';

import {
  EyeIcon,
  InboxIcon,
  type LucideIcon,
  PauseIcon,
  PlayIcon,
  ShoppingBagIcon,
  Undo2Icon,
  UserCheckIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ChannelLabel } from '@/components/channel';
import { EmptyState, LoadingBlock, QueryView } from '@/components/states';
import { Badge, type Tone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/input';
import { Segmented } from '@/components/ui/tabs';
import type { TrackedEvent } from '@/lib/api/types';
import { useClock } from '@/lib/clock';
import { readEvent, sourceOf } from '@/lib/events';
import { useFresh } from '@/lib/hooks/use-fresh';
import { useEvents } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { EventDrawer } from './event-drawer';

const TYPES = ['', 'visit', 'identify', 'order', 'refund'] as const;
const STATUSES = ['', 'queued', 'done', 'rejected'] as const;
const PAGE = 50;

const TYPE_ICON: Record<TrackedEvent['type'], LucideIcon> = {
  visit: EyeIcon,
  identify: UserCheckIcon,
  order: ShoppingBagIcon,
  refund: Undo2Icon,
};
export const STATUS_TONE: Record<TrackedEvent['status'], Tone> = {
  done: 'good',
  queued: 'warning',
  rejected: 'critical',
};

/** The live event debugger: what was sent, what was understood, and every detail in a drawer. */
export function EventsCard({ isNew }: { isNew: boolean }) {
  const t = useTranslations('health.events');
  const [filter, setFilter] = useState({ type: '', status: '', before: '' });
  const [held, setHeld] = useState<TrackedEvent[] | null>(null);
  const [opened, setOpened] = useState<TrackedEvent | null>(null);
  const query = useEvents(filter);
  const change = (next: Partial<typeof filter>) => {
    setHeld(null);
    setFilter({ ...filter, before: '', ...next });
  };
  const events = held ?? query.data ?? [];
  const last = events.at(-1);
  return (
    <Card id="events" data-events className="scroll-mt-28 lg:scroll-mt-20">
      <CardHeader
        title={t('title')}
        note={t('note')}
        actions={
          <Button
            variant="outline"
            size="sm"
            data-action="hold"
            aria-pressed={held !== null}
            disabled={!query.data?.length || Boolean(filter.before)}
            onClick={() => setHeld(held ? null : (query.data ?? null))}
          >
            {held ? <PlayIcon aria-hidden /> : <PauseIcon aria-hidden />}
            {t(held ? 'follow' : 'hold')}
          </Button>
        }
      />
      <div className="flex flex-wrap items-center gap-2 px-4 pb-3 sm:px-5">
        <Segmented
          label={t('type.label')}
          value={filter.type}
          onChange={(type) => change({ type })}
          options={TYPES.map((type) => ({ value: type, label: t(`type.${type || 'all'}`) }))}
        />
        <NativeSelect
          aria-label={t('status.label')}
          data-filter="status"
          className="h-8.5 w-auto text-[13px]"
          value={filter.status}
          onChange={(event) => change({ status: event.target.value })}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {t(`status.${status || 'all'}`)}
            </option>
          ))}
        </NativeSelect>
        <span role="status" className="text-[13px] text-muted-foreground">
          {held ? t('held') : null}
        </span>
      </div>
      {/* A fixed height, so nothing below moves while events arrive. */}
      <div
        className="h-[30rem] scrollbar-thin overflow-y-auto border-t"
        tabIndex={0}
        role="region"
        aria-label={t('title')}
      >
        <QueryView query={query} loading={<LoadingBlock rows={9} className="p-4 sm:p-5" />}>
          {() =>
            events.length ? (
              // A new selection is a new list: only what arrives afterwards lights up.
              <EventList
                key={`${filter.type}-${filter.status}-${filter.before}`}
                events={events}
                onOpen={setOpened}
              />
            ) : (
              <EmptyState
                icon={InboxIcon}
                className="m-4 sm:m-5"
                title={t(isNew ? 'noneYet' : 'none')}
                body={t(isNew ? 'noneYetBody' : 'noneBody')}
              />
            )
          }
        </QueryView>
      </div>
      <div className="flex min-h-13 flex-wrap items-center justify-end gap-2 border-t px-4 py-2 sm:px-5">
        {filter.before ? (
          <Button
            variant="ghost"
            size="sm"
            data-action="newest"
            onClick={() => change({ before: '' })}
          >
            {t('newest')}
          </Button>
        ) : null}
        <Button
          variant="outline"
          size="sm"
          data-action="older"
          disabled={events.length < PAGE || !last}
          onClick={() => last && change({ before: String(last.id) })}
        >
          {t('older')}
        </Button>
      </div>
      <EventDrawer event={opened} onClose={() => setOpened(null)} />
    </Card>
  );
}

function EventList({
  events,
  onOpen,
}: {
  events: readonly TrackedEvent[];
  onOpen: (event: TrackedEvent) => void;
}) {
  const t = useTranslations('health.events');
  const format = useFormat();
  const clock = useClock();
  const fresh = useFresh(events.map((event) => event.id));
  return (
    <ul className="divide-y">
      {events.map((event) => {
        const Icon = TYPE_ICON[event.type];
        return (
          <li key={event.id}>
            <button
              type="button"
              data-event={event.id}
              data-type={event.type}
              data-status={event.status}
              onClick={() => onOpen(event)}
              className={cn(
                'grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-2.5 text-start text-[13px] outline-none hover:bg-secondary/50 focus-visible:bg-secondary/70 sm:grid-cols-[8.5rem_7.5rem_minmax(0,1fr)_auto] sm:px-5',
                fresh.has(event.id) && 'animate-flash',
              )}
            >
              <span className="flex items-center gap-2 font-medium">
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                {t(`one.${event.type}`)}
              </span>
              <time
                dateTime={event.at}
                title={format.dateTime(event.at)}
                className="text-xs text-muted-foreground tabular max-sm:text-end"
              >
                {format.relative(event.at, clock)}
              </time>
              <span className="min-w-0 max-sm:col-span-2">
                <Understood event={event} />
              </span>
              <span className="flex items-center justify-end gap-1.5 max-sm:col-span-2 max-sm:justify-start">
                {event.status === 'done' ? null : (
                  <Badge tone={STATUS_TONE[event.status]}>{t(`status.${event.status}`)}</Badge>
                )}
                <Badge tone="outline">{t(`source.${sourceOf(event)}`)}</Badge>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** One line about what the event turned into. Names and numbers come from outside: plain text. */
function Understood({ event }: { event: TrackedEvent }) {
  const t = useTranslations('health.events');
  const format = useFormat();
  const money = useMinor();
  const read = readEvent(event);
  if (event.note)
    return (
      <span dir="auto" className="block truncate text-left text-critical rtl:text-right">
        {event.note}
      </span>
    );
  if (read.channel)
    return (
      <span className="flex min-w-0 items-center gap-2">
        <ChannelLabel channel={read.channel} className="shrink-0" />
        {read.campaign ? (
          <span
            dir="auto"
            className="truncate text-left text-muted-foreground rtl:text-right"
            title={read.campaign}
          >
            {read.campaign}
          </span>
        ) : null}
      </span>
    );
  const known = read.identifiers.flatMap((key) => (isKnownId(key) ? [t(`id.${key}`)] : []));
  return (
    <span className="flex min-w-0 items-center gap-3">
      {read.orderId ? (
        <span className="truncate font-mono text-xs">
          <bdi>{read.orderId}</bdi>
        </span>
      ) : null}
      {read.amount === null ? null : (
        <span className="shrink-0 font-medium tabular">{money(read.amount)}</span>
      )}
      <span className="truncate text-muted-foreground">
        {known.length ? t('by', { list: format.list(known) }) : t('anonymous')}
      </span>
    </span>
  );
}

export const isKnownId = (key: string): key is 'email' | 'phone' | 'customer' =>
  key === 'email' || key === 'phone' || key === 'customer';

/** Events keep amounts in the smallest unit of the shop's currency. */
export function useMinor() {
  const format = useFormat();
  const { workspace } = useWorkspace();
  return (amount: number) => format.money(amount / 10 ** workspace.currencyDecimals);
}
