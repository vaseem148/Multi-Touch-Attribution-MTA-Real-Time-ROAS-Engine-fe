'use client';

import { useTranslations } from 'next-intl';
import { ChannelLabel, useChannelName } from '@/components/channel';
import { ChartFrame } from '@/components/charts/chart-frame';
import type { Journeys } from '@/lib/api/types';
import { channelColor } from '@/lib/channels';
import { clearestOpener, rolesOf } from '@/lib/journeys';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

/**
 * Openers and closers: for every channel a bar towards the start for journeys it opened and a bar
 * towards the end for journeys it closed. The list goes from the openers to the closers.
 */
export function RolesCard({ journeys }: { journeys: Journeys }) {
  const t = useTranslations('journeys');
  const format = useFormat();
  const name = useChannelName();
  const rows = rolesOf(journeys.roles);
  const most = Math.max(1, ...rows.flatMap((row) => [row.first, row.last]));
  const opener = clearestOpener(rows);
  const row =
    'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-px sm:grid-cols-subgrid sm:col-span-2';
  return (
    <ChartFrame
      title={t('rolesTitle')}
      note={t('rolesNote')}
      table={() => ({
        head: ['', t('first'), t('middle'), t('last'), t('alone')],
        rows: rows.map((role) => ({
          key: role.channel,
          cells: [
            name(role.channel),
            format.number(role.first),
            format.number(role.middle),
            format.number(role.last),
            format.number(role.alone),
          ],
        })),
      })}
      footer={
        opener
          ? t('rolesFoot', {
              channel: name(opener.channel),
              first: format.number(opener.first),
              last: format.number(opener.last),
            })
          : undefined
      }
    >
      <ul className="grid grid-cols-1 gap-y-2.5 sm:grid-cols-[minmax(0,auto)_minmax(0,1fr)_minmax(0,1fr)] sm:gap-y-2">
        <li
          aria-hidden
          className="grid grid-cols-subgrid text-xs leading-4 text-muted-foreground sm:col-span-3"
        >
          <span className={cn(row, 'sm:col-start-2')}>
            <span className="pe-2 text-end">{t('first')}</span>
            <span className="ps-2">{t('last')}</span>
          </span>
        </li>
        {rows.map((role) => (
          <li
            key={role.channel}
            data-role={role.channel}
            className="grid grid-cols-subgrid items-center gap-y-1 text-sm sm:col-span-3"
          >
            <ChannelLabel channel={role.channel} className="sm:pe-4" />
            <span className={row}>
              <Wing
                value={role.first}
                most={most}
                label={t('first')}
                channel={role.channel}
                start
              />
              <Wing value={role.last} most={most} label={t('last')} channel={role.channel} />
            </span>
          </li>
        ))}
      </ul>
    </ChartFrame>
  );
}

function Wing({
  value,
  most,
  label,
  channel,
  start = false,
}: {
  value: number;
  most: number;
  label: string;
  channel: string;
  start?: boolean;
}) {
  const format = useFormat();
  return (
    <span className={cn('flex h-5 items-center gap-2', start && 'flex-row-reverse')}>
      <span
        aria-hidden
        className={cn('h-3', start ? 'rounded-s-[4px]' : 'rounded-e-[4px]')}
        style={{
          width: `${(value / most) * 78}%`,
          minWidth: value > 0 ? 2 : 0,
          background: channelColor(channel),
        }}
      />
      <span className="text-[13px] tabular">
        <span className="sr-only">{label} </span>
        {format.number(value)}
      </span>
    </span>
  );
}
