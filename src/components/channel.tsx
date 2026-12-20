'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { channelCode, channelColor, channelInk } from '@/lib/channels';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

/** Channel names in the reader's language. A channel that this version does not know keeps its key. */
export function useChannelName() {
  const t = useTranslations('channels');
  return useCallback(
    (key: string): string => (t.has(key as 'direct') ? t(key as 'direct') : key),
    [t],
  );
}

export function useRegionName() {
  const t = useTranslations('regions');
  return useCallback(
    (key: string): string => (t.has(key as 'dubai') ? t(key as 'dubai') : key),
    [t],
  );
}

/**
 * The sign of a channel, like the badge of a metro line: its colour and its code. Channels without
 * a source (no journey, baseline) are only an outline.
 */
export function ChannelSign({
  channel,
  size = 'md',
  className,
}: {
  channel: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const ink = channelInk(channel);
  return (
    <span
      aria-hidden
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-[5px] font-mono leading-none font-semibold',
        size === 'sm' && 'h-4 w-5 text-[9px]',
        size === 'md' && 'h-5 w-6 text-[10px]',
        size === 'lg' && 'h-7 w-8 rounded-md text-xs',
        !ink && 'border border-dashed border-claim text-muted-foreground',
        className,
      )}
      style={ink ? { background: channelColor(channel), color: ink } : undefined}
    >
      {channelCode(channel)}
    </span>
  );
}

export function ChannelLabel({
  channel,
  size,
  className,
}: {
  channel: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const name = useChannelName()(channel);
  return (
    <span className={cn('inline-flex max-w-full min-w-0 items-center gap-2', className)}>
      <ChannelSign channel={channel} size={size} />
      <span className="truncate" title={name}>
        {name}
      </span>
    </span>
  );
}

/** The visits before an order, oldest first, as a row of channel signs. */
export function PathSigns({
  path,
  winner,
  limit = 8,
  className,
}: {
  path: readonly string[];
  winner?: string | null;
  limit?: number;
  className?: string;
}) {
  const t = useTranslations('journeys');
  const name = useChannelName();
  const { list } = useFormat();
  if (!path.length) return <ChannelLabel channel="unattributed" size="sm" className={className} />;
  const hidden = Math.max(0, path.length - limit);
  const shown = hidden ? path.slice(-limit) : path;
  return (
    <span
      role="img"
      aria-label={t('pathOf', { path: list(path.map(name)) })}
      title={list(path.map(name))}
      className={cn('inline-flex flex-wrap items-center gap-y-1', className)}
    >
      {hidden ? (
        <span className="me-1 text-[11px] text-muted-foreground tabular">+{hidden}</span>
      ) : null}
      {shown.map((channel, index) => (
        <span key={index} className="inline-flex items-center">
          {index ? <span className="h-px w-1.5 bg-axis" /> : null}
          <ChannelSign
            channel={channel}
            size="sm"
            className={cn(channel === winner && 'ring-2 ring-money ring-offset-1 ring-offset-card')}
          />
        </span>
      ))}
    </span>
  );
}
