'use client';

import { useTranslations } from 'next-intl';
import { type CSSProperties, useId, useState } from 'react';
import { ChannelSign, useChannelName, useRegionName } from '@/components/channel';
import type { LiveOrder } from '@/lib/api/types';
import { channelColor } from '@/lib/channels';
import { flowPath, ribbonPath } from '@/lib/charts/scale';
import { useClock } from '@/lib/clock';
import { useFresh } from '@/lib/hooks/use-fresh';
import { useWidth } from '@/lib/hooks/use-width';
import { dotGap, type Flow, layoutRiver, type Span } from '@/lib/river';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

const HEIGHT = 472;
const ORDERS = 8;
/** Seconds that a dot needs from the channel to the middle of the river. */
const CROSSING = 9;

type Focus = { order: number } | { channel: string } | null;

const middleOf = (span: Span) => (span.top + span.bottom) / 2;
const touches = (focus: Focus, flow: Flow) =>
  !focus || ('order' in focus ? flow.order === focus.order : flow.channel === focus.channel);

/**
 * Visits of the last hour on one side, the newest orders on the other. Dots are visits; a ribbon is
 * the money of an order, on its way from the channel that gets most of the credit. A new order
 * sends a light along every visit that led to it.
 */
export function CreditRiver({
  visits,
  orders: all,
  onOpen,
}: {
  visits: Readonly<Record<string, number>>;
  orders: readonly LiveOrder[];
  onOpen: (id: number) => void;
}) {
  const t = useTranslations('river');
  const tj = useTranslations('journeys');
  const name = useChannelName();
  const region = useRegionName();
  const format = useFormat();
  const clock = useClock();
  const id = useId().replace(/\W/g, '');
  const [ref, width] = useWidth();
  const [focus, setFocus] = useState<Focus>(null);

  const orders = all.slice(0, ORDERS);
  const fresh = useFresh(orders.map((order) => order.id));
  const small = width < 640;
  const left = small ? 54 : 208;
  const right = small ? 122 : 236;
  const plot = Math.max(0, width - left - right);
  const {
    channels,
    orders: nodes,
    flows,
  } = layoutRiver(visits, orders, {
    height: HEIGHT,
    gap: 5,
    channel: 24,
    order: 54,
  });
  const reach = plot * 0.46;

  return (
    <div
      ref={ref}
      className="relative"
      style={{ height: HEIGHT }}
      role="group"
      aria-label={t('label')}
      onPointerLeave={() => setFocus(null)}
    >
      {plot > 0 ? (
        <svg
          width={plot}
          height={HEIGHT}
          className="absolute inset-y-0 overflow-visible rtl:-scale-x-100"
          style={{ insetInlineStart: left }}
          aria-hidden
        >
          <defs>
            {channels.map(({ key }, index) => (
              <g key={key}>
                <linearGradient
                  id={`${id}s${index}`}
                  gradientUnits="userSpaceOnUse"
                  x1={0}
                  x2={reach}
                >
                  <stop offset="0%" stopColor={channelColor(key)} />
                  <stop offset="60%" stopColor={channelColor(key)} stopOpacity={0.9} />
                  <stop offset="100%" stopColor={channelColor(key)} stopOpacity={0} />
                </linearGradient>
                <linearGradient
                  id={`${id}w${index}`}
                  gradientUnits="userSpaceOnUse"
                  x1={0}
                  x2={plot}
                >
                  <stop offset="0%" stopColor={channelColor(key)} />
                  <stop offset="45%" stopColor={channelColor(key)} />
                  <stop offset="100%" stopColor="var(--money-strong)" />
                </linearGradient>
              </g>
            ))}
          </defs>
          {channels.map((node) => (
            <rect
              key={node.key}
              x={0}
              y={node.top}
              width={4}
              height={node.bottom - node.top}
              rx={2}
              fill={channelColor(node.key)}
              className="[transition:y_700ms_ease,height_700ms_ease]"
            />
          ))}
          {flows.map((flow) => {
            const color = channels.findIndex((node) => node.key === flow.channel);
            const on = touches(focus, flow);
            return flow.winner ? (
              <path
                key={flow.key}
                d={ribbonPath({ x: 4, ...flow.from }, { x: plot - 4, ...flow.to })}
                fill={`url(#${id}w${color})`}
                opacity={on ? (focus ? 0.85 : 0.5) : 0.08}
                className="[transition:d_700ms_ease,opacity_200ms]"
              />
            ) : (
              <path
                key={flow.key}
                d={flowPath(
                  { x: 4, y: middleOf(flow.from) },
                  { x: plot - 4, y: middleOf(flow.to) },
                )}
                fill="none"
                stroke={channelColor(flow.channel)}
                strokeWidth={focus && on ? 2 : 1.25}
                opacity={on ? (focus ? 0.95 : 0.4) : 0.06}
                className="[transition:d_700ms_ease,opacity_200ms]"
              />
            );
          })}
          {channels.map((node, index) => {
            const y = middleOf(node);
            const gap = dotGap(reach, node.visits);
            return gap ? (
              <path
                key={node.key}
                d={flowPath({ x: 8, y }, { x: reach, y: HEIGHT / 2 + (y - HEIGHT / 2) * 0.62 })}
                fill="none"
                stroke={`url(#${id}s${index})`}
                strokeWidth={5}
                strokeLinecap="round"
                strokeDasharray={`0 ${gap}`}
                className="animate-drift [transition:d_700ms_ease,opacity_200ms]"
                opacity={focus && !('channel' in focus && focus.channel === node.key) ? 0.25 : 1}
                style={{ '--gap': gap, '--drift': `${(CROSSING * gap) / reach}s` } as CSSProperties}
              />
            ) : null;
          })}
          {flows.map((flow) =>
            fresh.has(flow.order) ? (
              <path
                key={`light-${flow.key}`}
                d={flowPath(
                  { x: 4, y: middleOf(flow.from) },
                  { x: plot - 4, y: middleOf(flow.to) },
                )}
                pathLength={1}
                strokeDasharray="0.25 1.25"
                fill="none"
                stroke="var(--money-strong)"
                strokeWidth={flow.winner ? 5 : 2.5}
                strokeLinecap="round"
                className="animate-comet motion-reduce:hidden"
              />
            ) : null,
          )}
          {nodes.map((node) => (
            <rect
              key={node.key}
              x={plot - 4}
              y={node.bar.top}
              width={4}
              height={node.bar.bottom - node.bar.top}
              rx={2}
              fill="var(--money)"
              className="[transition:y_700ms_ease,height_700ms_ease]"
            />
          ))}
        </svg>
      ) : null}
      <ul className="absolute inset-y-0 start-0" style={{ width: left }} aria-label={t('channels')}>
        {channels.map((node) => (
          <li
            key={node.key}
            className={cn(
              'absolute inset-x-0 flex items-center gap-2 pe-2.5 text-[13px] transition-[top,height,opacity] duration-700',
              focus &&
                !('channel' in focus
                  ? focus.channel === node.key
                  : flows.some(
                      (flow) => flow.order === focus.order && flow.channel === node.key,
                    )) &&
                'opacity-35',
            )}
            style={{ top: node.top, height: node.bottom - node.top }}
            onPointerEnter={() => setFocus({ channel: node.key })}
          >
            <ChannelSign channel={node.key} />
            <span className="min-w-0 flex-1 truncate max-sm:sr-only">{name(node.key)}</span>
            <span className="font-medium tabular max-sm:ms-auto max-sm:text-xs">
              {format.number(node.visits)}
              <span className="sr-only"> {t('visits')}</span>
            </span>
          </li>
        ))}
      </ul>
      <ul className="absolute inset-y-0 end-0" style={{ width: right }} aria-label={t('orders')}>
        {nodes.map((node, index) => {
          const order = orders[index];
          return (
            <li
              key={node.key}
              className="absolute inset-x-0 transition-[top] duration-700"
              style={{ top: node.top, height: node.bottom - node.top }}
            >
              <button
                type="button"
                data-order={order.id}
                onClick={() => onOpen(order.id)}
                onPointerEnter={() => setFocus({ order: order.id })}
                onFocus={() => setFocus({ order: order.id })}
                onBlur={() => setFocus(null)}
                aria-label={`${order.externalId}, ${format.money(order.revenue)}. ${
                  order.path.length
                    ? tj('pathOf', { path: format.list(order.path.map(name)) })
                    : name('unattributed')
                }`}
                className={cn(
                  'flex h-full w-full cursor-pointer flex-col justify-center rounded-e-md ps-3 pe-2 text-start transition-[background-color,opacity] outline-none hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:ring-inset',
                  fresh.has(order.id) && 'animate-flash',
                  focus && 'order' in focus && focus.order !== order.id && 'opacity-45',
                  focus &&
                    'channel' in focus &&
                    !order.path.includes(focus.channel) &&
                    'opacity-35',
                )}
              >
                <span className="flex items-baseline gap-2">
                  <span className="text-sm leading-5 font-semibold tabular">
                    {format.money(order.revenue)}
                  </span>
                  {order.winner ? (
                    <ChannelSign channel={order.winner} size="sm" className="ms-auto self-center" />
                  ) : (
                    <ChannelSign channel="unattributed" size="sm" className="ms-auto self-center" />
                  )}
                </span>
                <span className="truncate text-xs leading-4 text-muted-foreground">
                  {order.region ? region(order.region) : '–'}
                  <span className="max-sm:hidden">, {format.relative(order.at, clock)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
