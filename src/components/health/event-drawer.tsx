'use client';

import { CheckIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ChannelLabel } from '@/components/channel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogDescription, DialogTitle, SheetContent } from '@/components/ui/dialog';
import { Link } from '@/i18n/navigation';
import type { TrackedEvent } from '@/lib/api/types';
import { evidenceOf, readEvent, sourceOf } from '@/lib/events';
import { useOrderDrawer } from '@/lib/url-state';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { CodeBlock } from './code-block';
import { isKnownId, STATUS_TONE, useMinor } from './events-card';

/** One event in full: what it means, why it counts for its channel, and what was stored. */
export function EventDrawer({
  event,
  onClose,
}: {
  event: TrackedEvent | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={event !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        className="max-w-lg scrollbar-thin overflow-y-auto"
        data-drawer="event"
        data-event-id={event?.id}
      >
        {event ? <Detail event={event} onClose={onClose} /> : null}
      </SheetContent>
    </Dialog>
  );
}

function Detail({ event, onClose }: { event: TrackedEvent; onClose: () => void }) {
  const t = useTranslations('health.event');
  const te = useTranslations('health.events');
  const format = useFormat();
  const money = useMinor();
  const { open } = useOrderDrawer();
  const { workspace } = useWorkspace();
  const read = readEvent(event);
  const known = read.identifiers.flatMap((key) => (isKnownId(key) ? [te(`id.${key}`)] : []));
  const raw = (value: string) => <span className="raw-text">{value}</span>;

  const person =
    event.type === 'visit'
      ? null
      : read.refused
        ? t('noConsent')
        : known.length
          ? te('by', { list: format.list(known) })
          : te('anonymous');
  const facts: [string, ReactNode][] = [
    ['channel', read.channel ? <ChannelLabel key="channel" channel={read.channel} /> : null],
    [t('campaign'), read.campaign ? raw(read.campaign) : null],
    [t('page'), read.landing ? raw(read.landing) : null],
    [
      t('engaged'),
      event.type === 'visit' && read.engaged !== null
        ? t(read.engaged ? 'engagedYes' : 'engagedNo')
        : null,
    ],
    [t('order'), read.orderId ? raw(read.orderId) : null],
    [t('amount'), read.amount === null ? null : money(read.amount)],
    [t('person'), person],
  ];

  return (
    <div className="grid grid-cols-1 gap-7 p-5 sm:p-7">
      <header className="pe-8">
        <p className="eyebrow">{t('number', { id: String(event.id) })}</p>
        <DialogTitle className="mt-1 text-xl">{te(`one.${event.type}`)}</DialogTitle>
        <DialogDescription className="mt-1">
          {t('happened')}: {format.dateTime(event.at)}
          {/* The demo market has its own clock, so the two times would not fit together there. */}
          {workspace.isSimulated ? null : (
            <span className="block">
              {t('received')}: {format.dateTime(event.receivedAt)}
            </span>
          )}
        </DialogDescription>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge tone={STATUS_TONE[event.status]}>{te(`status.${event.status}`)}</Badge>
          <Badge tone="outline">
            {te('from')}: {te(`source.${sourceOf(event)}`)}
          </Badge>
        </div>
      </header>

      {event.note ? (
        <section className="rounded-lg border border-critical/30 bg-critical/5 px-4 py-3">
          <h3 className="text-sm font-semibold text-critical">{t('why')}</h3>
          <p className="mt-1 text-sm raw-text" dir="auto">
            {event.note}
          </p>
        </section>
      ) : null}

      <section>
        <h3 className="text-[15px] font-semibold">{t('understood')}</h3>
        {event.status === 'queued' ? (
          <p className="mt-1 text-sm text-muted-foreground">{t('waiting')}</p>
        ) : null}
        <dl className="mt-2 divide-y text-sm">
          {facts.map(([label, value]) =>
            value === null ? null : (
              <div key={label} className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 py-2">
                <dt className="text-muted-foreground">
                  {label === 'channel' ? te('what') : label}
                </dt>
                <dd className="min-w-0 font-medium">{value}</dd>
              </div>
            ),
          )}
        </dl>
        {read.order === null ? null : (
          <Button
            size="sm"
            variant="outline"
            className="mt-3"
            data-action="open-order"
            onClick={() => {
              const { order } = read;
              onClose();
              if (order !== null) open(order);
            }}
          >
            {t('openOrder')}
          </Button>
        )}
      </section>

      <Evidence event={event} />

      <section>
        <h3 className="text-[15px] font-semibold">{t('stored')}</h3>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{t('storedNote')}</p>
        <CodeBlock
          wrap
          name="payload"
          label={t('stored')}
          code={JSON.stringify(event.payload, null, 2)}
          className="mt-3"
        />
      </section>
    </div>
  );
}

/** The kinds of evidence from strong to weak. The first one that is there decides. */
function Evidence({ event }: { event: TrackedEvent }) {
  const t = useTranslations('health.event');
  const { isOwner } = useWorkspace();
  const steps = evidenceOf(event);
  if (!steps.length) return null;
  return (
    <section data-evidence>
      <h3 className="text-[15px] font-semibold">{t('decided')}</h3>
      <p className="mt-0.5 text-[13px] text-muted-foreground">{t('decidedNote')}</p>
      <ol className="mt-3 grid gap-1">
        {steps.map(({ key, state, found }, index) => {
          const here = state === 'decided';
          return (
            <li
              key={key}
              data-step={key}
              data-state={state}
              className={cn(
                'grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-start gap-x-3 rounded-lg border border-transparent px-3 py-2 text-[13px]',
                here ? 'border-money/40 bg-money-soft' : 'text-muted-foreground',
              )}
            >
              <span className="font-mono text-xs leading-5" aria-hidden>
                {here ? <CheckIcon className="mt-0.5 size-4 text-money-text" /> : index + 1}
              </span>
              <span className="min-w-0">
                <span className={cn('block leading-5', here && 'font-medium text-foreground')}>
                  {t(`step.${key}`)}
                </span>
                {found.length ? (
                  <span className="mt-0.5 block font-mono text-xs raw-text">
                    {found.join(' / ')}
                  </span>
                ) : null}
              </span>
              <span className={cn('text-xs leading-5', here && 'font-medium text-money-text')}>
                {t(here ? 'here' : state === 'empty' ? 'notFound' : 'notNeeded')}
              </span>
            </li>
          );
        })}
      </ol>
      {isOwner ? (
        <Button asChild variant="link" size="sm" className="mt-2 px-0">
          <Link href="/settings?tab=rules">{t('rules')}</Link>
        </Button>
      ) : null}
    </section>
  );
}
