'use client';

import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment, type ReactNode } from 'react';
import { ChannelSign, useChannelName } from '@/components/channel';
import { Mark } from '@/components/charts/marks';
import { Change } from '@/components/kpi';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import type { Calibration, PerformanceRow } from '@/lib/api/types';
import { channelKind } from '@/lib/channels';
import { changeOf } from '@/lib/format';
import { type Groups, type Sort, type SortKey, sortRows, totalOf } from '@/lib/performance';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { RoasAxis, RoasTrack, Trend } from './roas-track';
import type { TableState, View } from './use-table-state';

type ColumnKey = SortKey | 'plot' | 'trend';
interface Column {
  key: ColumnKey;
  /** Width in the head; the first column takes what is left. */
  width: string;
  /** The room that the table needs before this column appears. */
  show?: keyof typeof SHOW;
}

const SHOW = {
  lg: 'hidden @lg:table-cell',
  '2xl': 'hidden @2xl:table-cell',
  '4xl': 'hidden @4xl:table-cell',
  '5xl': 'hidden @5xl:table-cell',
} as const;

const COLUMNS: Record<View, readonly Column[]> = {
  money: [
    { key: 'spend', width: 'w-24', show: 'lg' },
    { key: 'revenue', width: 'w-26', show: '2xl' },
    { key: 'roas', width: 'w-20 @lg:w-27' },
    { key: 'plot', width: 'w-40 @4xl:w-52', show: '2xl' },
    { key: 'platformRoas', width: 'w-18 @lg:w-20' },
    { key: 'orders', width: 'w-18', show: '4xl' },
    { key: 'costPerOrder', width: 'w-24', show: '4xl' },
    { key: 'trend', width: 'w-30', show: '5xl' },
  ],
  traffic: [
    { key: 'spend', width: 'w-24', show: '2xl' },
    { key: 'impressions', width: 'w-27', show: '4xl' },
    { key: 'clicks', width: 'w-20', show: 'lg' },
    { key: 'clickPrice', width: 'w-22', show: '2xl' },
    { key: 'visits', width: 'w-20' },
    { key: 'orders', width: 'w-20', show: '4xl' },
    { key: 'conversionRate', width: 'w-22' },
    { key: 'newOrders', width: 'w-24', show: '4xl' },
    { key: 'trend', width: 'w-30', show: '5xl' },
  ],
};

/** The keys that can be sorted on in a view, for the list that replaces hidden heads on a phone. */
export const sortKeysOf = (view: View): SortKey[] => [
  'name',
  ...COLUMNS[view].flatMap(({ key }) => (key === 'plot' || key === 'trend' ? [] : [key])),
];

interface Frame {
  table: TableState;
  columns: readonly Column[];
  ticks: readonly number[];
  target: number;
  tested: ReadonlyMap<string, Calibration>;
}

/**
 * Spend, credit and claims in one dense table. Every group starts with its own sum, and a channel
 * opens to its campaigns.
 */
export function PerformanceTable({
  groups,
  campaigns,
  calibrations,
  table,
  ticks,
  target,
}: {
  groups: Groups;
  /** Rows per campaign, for the channel that is open. Undefined while they load. */
  campaigns: readonly PerformanceRow[] | undefined;
  calibrations: readonly Calibration[];
  table: TableState;
  ticks: readonly number[];
  target: number;
}) {
  const t = useTranslations('campaigns');
  const frame: Frame = {
    table,
    columns: COLUMNS[table.view],
    ticks,
    target,
    tested: new Map(calibrations.map((item) => [item.channel, item])),
  };
  const sections = [
    { key: 'paid', rows: groups.paid },
    { key: 'owned', rows: groups.owned },
    { key: 'free', rows: groups.moved ? [...groups.free, groups.moved] : groups.free },
  ] as const;
  return (
    <div className="@container">
      <table className="w-full table-fixed text-[13px]" data-table={table.view}>
        <caption className="sr-only">{t('tableTitle')}</caption>
        <Head frame={frame} />
        {sections.map(({ key, rows }) =>
          rows.length ? (
            <Fragment key={key}>
              <GroupLine frame={frame} title={t(`group.${key}`)} rows={rows} />
              <Lines
                frame={frame}
                rows={rows.filter((row) => row !== groups.moved)}
                campaigns={campaigns}
              />
            </Fragment>
          ) : null,
        )}
        {groups.moved ? <MovedLine frame={frame} row={groups.moved} /> : null}
      </table>
      {groups.moved ? (
        <p className="max-w-3xl px-4 pb-5 text-xs leading-5 text-pretty text-muted-foreground sm:ps-[4.6rem]">
          {t(`${movedKey(groups.moved)}Body`)}
        </p>
      ) : null}
    </div>
  );
}

/** Experiments can give to the ads (the rest shrinks) or take from them (the rest grows). */
const movedKey = (row: PerformanceRow) => (row.revenue < 0 ? 'moved' : 'anyway');

function Head({ frame: { table, columns, ticks } }: { frame: Frame }) {
  const t = useTranslations('campaigns');
  const first = table.level === 'campaign' ? t('col.campaign') : t('col.name');
  return (
    <thead className="text-xs text-muted-foreground">
      <tr className="align-bottom">
        <SortHead id="name" label={first} table={table} className="ps-4 text-start sm:ps-5" />
        {columns.map(({ key, width, show }) => {
          const className = cn(width, show && SHOW[show]);
          if (key === 'plot')
            return (
              <th key={key} scope="col" className={cn('pb-2 font-medium', className)}>
                <span className="sr-only">{t('col.plot')}</span>
                <RoasAxis ticks={ticks} />
              </th>
            );
          if (key === 'trend')
            return (
              <th
                key={key}
                scope="col"
                title={t('hint.trend')}
                className={cn('pe-5 pb-2 text-end font-medium', className)}
              >
                {t('col.trend')}
              </th>
            );
          return (
            <SortHead
              key={key}
              id={key}
              label={t(`col.${key}`)}
              hint={
                key === 'revenue' || key === 'roas' || key === 'platformRoas'
                  ? t(`hint.${key}`)
                  : undefined
              }
              table={table}
              end
              className={className}
            />
          );
        })}
      </tr>
    </thead>
  );
}

function SortHead({
  id,
  label,
  hint,
  table: { sort, setSort },
  end = false,
  className,
}: {
  id: SortKey;
  label: string;
  hint?: string;
  table: Pick<TableState, 'sort' | 'setSort'>;
  end?: boolean;
  className?: string;
}) {
  const on = sort.key === id;
  const Icon = on ? (sort.down ? ArrowDownIcon : ArrowUpIcon) : ChevronsUpDownIcon;
  // Names read from A, numbers from the largest; a second click turns the order around.
  const next: Sort = { key: id, down: on ? !sort.down : id !== 'name' };
  return (
    <th
      scope="col"
      aria-sort={on ? (sort.down ? 'descending' : 'ascending') : 'none'}
      className={cn('pb-1 font-medium', className)}
    >
      <button
        type="button"
        data-sort={id}
        title={hint}
        onClick={() => setSort(next)}
        className={cn(
          'group/sort inline-flex max-w-full cursor-pointer items-end gap-1 rounded-sm px-1.5 py-1 leading-4 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/70 @lg:px-2',
          end ? 'flex-row-reverse text-end' : '-ms-1.5 text-start @lg:-ms-2',
          on && 'text-foreground',
        )}
      >
        {label}
        <Icon
          className={cn(
            'mb-0.5 size-3 shrink-0',
            !on && 'opacity-0 group-hover/sort:opacity-70 group-focus-visible/sort:opacity-70',
          )}
          aria-hidden
        />
      </button>
    </th>
  );
}

/** The name of a group with its sum in every column, so the parts can be checked against it. */
function GroupLine({
  frame,
  title,
  rows,
}: {
  frame: Frame;
  title: string;
  rows: readonly PerformanceRow[];
}) {
  const total = totalOf(rows);
  return (
    <tbody className="border-y bg-secondary/55 font-semibold">
      <tr>
        <th scope="rowgroup" className="py-2 ps-4 text-start font-semibold sm:ps-5">
          <span className="block truncate">{title}</span>
          <Sums frame={frame} row={total} />
        </th>
        <Cells frame={frame} row={total} />
      </tr>
      <PhoneTrack frame={frame} row={total} />
    </tbody>
  );
}

function Lines({
  frame,
  rows,
  campaigns,
}: {
  frame: Frame;
  rows: readonly PerformanceRow[];
  campaigns: readonly PerformanceRow[] | undefined;
}) {
  const t = useTranslations('campaigns');
  const name = useChannelName();
  const { table } = frame;
  const single = table.level === 'campaign';
  const nameOf = (row: PerformanceRow) => row.campaign ?? t('noName');
  if (single)
    return sortRows(rows, table.sort, nameOf).map((row) => (
      <Line key={`${row.channel}-${row.campaignId}`} frame={frame} row={row}>
        <CampaignName frame={frame} row={row} />
      </Line>
    ));

  return sortRows(rows, table.sort, (row) => name(row.channel)).map((row) => {
    const kind = channelKind(row.channel);
    const opens = kind === 'paid' || kind === 'owned';
    const open = opens && table.channel === row.channel;
    const tested = frame.tested.get(row.channel);
    const label = name(row.channel);
    const parts = open ? campaigns?.filter((part) => part.channel === row.channel) : [];
    return (
      <Fragment key={row.channel}>
        <Line
          frame={frame}
          row={row}
          tested={tested}
          open={open}
          onToggle={opens ? () => table.setChannel(open ? null : row.channel) : undefined}
        >
          {opens ? (
            <button
              type="button"
              aria-expanded={open}
              aria-label={t(open ? 'close' : 'open', { channel: label })}
              data-open={row.channel}
              onClick={(event) => {
                event.stopPropagation();
                table.setChannel(open ? null : row.channel);
              }}
              className="-ms-1 grid size-5 shrink-0 cursor-pointer place-items-center rounded-sm text-muted-foreground outline-none group-hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/70"
            >
              <ChevronRightIcon
                className={cn(
                  'size-3.5 transition-transform duration-200 rtl:-scale-x-100',
                  open && 'rotate-90 rtl:-rotate-90',
                )}
                aria-hidden
              />
            </button>
          ) : (
            <span className="-ms-1 w-5 shrink-0" />
          )}
          <ChannelSign channel={row.channel} />
          <span className="min-w-0">
            <span className="block truncate font-medium" title={label}>
              {label}
            </span>
            <Sums frame={frame} row={row} />
          </span>
        </Line>
        {open && !parts ? (
          <tbody aria-busy="true">
            <tr className="relative h-20">
              <td>
                <Skeleton className="absolute inset-x-5 inset-y-2" />
              </td>
            </tr>
          </tbody>
        ) : null}
        {parts
          ? sortRows(parts, table.sort, nameOf).map((part) => (
              <Line key={part.campaignId ?? 'none'} frame={frame} row={part} inner>
                <CampaignName frame={frame} row={part} inner />
              </Line>
            ))
          : null}
      </Fragment>
    );
  });
}

/** The name as the ad account wrote it: plain text, in its own direction. */
function CampaignName({
  frame,
  row,
  inner = false,
}: {
  frame: Frame;
  row: PerformanceRow;
  inner?: boolean;
}) {
  const t = useTranslations('campaigns');
  const name = useChannelName();
  return (
    <>
      {inner ? (
        <span className="w-9 shrink-0" aria-hidden />
      ) : (
        <ChannelSign channel={row.channel} />
      )}
      <span className="min-w-0">
        <span className="sr-only">{name(row.channel)}: </span>
        {row.campaign ? (
          // Its own direction for the ellipsis, the side of the page for the rest.
          <span dir="auto" className="block truncate text-left rtl:text-right" title={row.campaign}>
            {row.campaign}
          </span>
        ) : (
          <span className="block truncate text-muted-foreground" title={t('noNameHint')}>
            {t('noName')}
          </span>
        )}
        <Sums frame={frame} row={row} />
      </span>
    </>
  );
}

/** Spend and what came of it, under the name while there is no room for those two columns. */
function Sums({ frame: { table }, row }: { frame: Frame; row: PerformanceRow }) {
  const t = useTranslations('campaigns.col');
  const format = useFormat();
  if (table.view !== 'money') return null;
  return (
    <span className="flex items-center gap-1 text-[11px] leading-4 font-normal whitespace-nowrap text-muted-foreground tabular @2xl:hidden">
      {row.spend > 0 ? (
        <>
          <span className="sr-only">{t('spend')}</span>
          {format.money(row.spend)}
          <ArrowRightIcon className="size-3 shrink-0 rtl:-scale-x-100" aria-hidden />
        </>
      ) : null}
      <span className="sr-only">{t('revenue')}</span>
      {format.money(row.revenue)}
    </span>
  );
}

function Line({
  frame,
  row,
  tested,
  inner = false,
  open = false,
  onToggle,
  children,
}: {
  frame: Frame;
  row: PerformanceRow;
  tested?: Calibration;
  /** A campaign under its channel. */
  inner?: boolean;
  open?: boolean;
  onToggle?: () => void;
  children: ReactNode;
}) {
  return (
    <tbody
      data-row={inner || row.campaign ? (row.campaignId ?? 'none') : row.channel}
      onClick={onToggle}
      className={cn(
        'group border-t transition-colors first-of-type:border-t-0',
        onToggle && 'cursor-pointer',
        inner ? 'border-border/60 bg-background/45 text-foreground/90' : 'hover:bg-secondary/35',
        open && 'bg-secondary/35',
      )}
    >
      <tr>
        <th scope="row" className="py-0 ps-4 pe-2 text-start font-normal sm:ps-5">
          <span className={cn('flex min-w-0 items-center gap-2', inner ? 'h-11 @2xl:h-9' : 'h-11')}>
            {children}
          </span>
        </th>
        <Cells frame={frame} row={row} tested={tested} />
      </tr>
      <PhoneTrack frame={frame} row={row} />
    </tbody>
  );
}

function Cells({
  frame: { columns, ticks, target, table },
  row,
  tested,
}: {
  frame: Frame;
  row: PerformanceRow;
  tested?: Calibration;
}) {
  const t = useTranslations('campaigns');
  const format = useFormat();
  const faint = 'text-muted-foreground';
  const blank = <span className={faint}>–</span>;
  const numbers: Record<Exclude<ColumnKey, 'plot' | 'trend' | 'name' | 'roas'>, ReactNode> = {
    spend: row.spend > 0 ? format.money(row.spend) : blank,
    revenue: format.money(row.revenue),
    platformRoas: row.platformRoas === null ? blank : format.ratio(row.platformRoas),
    orders: format.number(row.orders),
    costPerOrder:
      row.costPerOrder === null
        ? blank
        : format.money(row.costPerOrder, { digits: row.costPerOrder < 10 ? 2 : 0 }),
    impressions: row.impressions ? format.number(row.impressions) : blank,
    clicks: row.clicks ? format.number(row.clicks) : blank,
    clickPrice: row.clickPrice === null ? blank : format.money(row.clickPrice, { digits: 2 }),
    visits: row.visits ? format.number(row.visits) : blank,
    conversionRate: row.conversionRate === null ? blank : format.percent(row.conversionRate, 1),
    newOrders: row.newOrders >= 0.5 ? format.number(row.newOrders) : blank,
  };
  const before: Partial<Record<ColumnKey, string>> = {
    spend: format.money(row.previous.spend),
    revenue: format.money(row.previous.revenue),
    orders: format.number(row.previous.orders),
    costPerOrder: format.money(row.previous.costPerOrder),
  };
  return columns.map(({ key, show }) => {
    const visible = show && SHOW[show];
    if (key === 'plot')
      return (
        <td key={key} className={cn('relative p-0', visible)}>
          {row.spend > 0 ? <RoasTrack row={row} ticks={ticks} target={target} /> : null}
        </td>
      );
    if (key === 'trend')
      return (
        <td key={key} className={cn('py-0 ps-2 pe-5', visible)}>
          <Trend revenue={row.dailyRevenue} spend={row.dailySpend} />
        </td>
      );
    if (key === 'roas')
      return (
        <td key={key} className="px-2 text-end whitespace-nowrap tabular">
          {row.roas === null ? (
            blank
          ) : (
            <span className="inline-flex items-center justify-end gap-1.5">
              {tested ? <Tested calibration={tested} /> : null}
              <Change
                value={changeOf(row.roas, row.previous.roas)}
                className="hidden text-[11px] font-normal @lg:inline-flex [&_svg]:size-3"
              />
              <span className={cn('font-semibold', row.roas >= target && 'text-money-text')}>
                {format.ratio(row.roas)}
              </span>
            </span>
          )}
        </td>
      );
    if (key === 'name') return null;
    return (
      <td
        key={key}
        title={before[key] ? t('before', { value: before[key] }) : undefined}
        className={cn(
          'px-2 text-end whitespace-nowrap tabular',
          key === 'platformRoas' && `${faint} max-@2xl:pe-4`,
          key === 'conversionRate' && table.view === 'traffic' && 'max-@4xl:pe-4',
          visible,
        )}
      >
        {numbers[key]}
      </td>
    );
  });
}

/** An ice diamond: this credit was corrected by what an experiment measured. */
function Tested({ calibration }: { calibration: Calibration }) {
  const t = useTranslations('campaigns');
  const format = useFormat();
  const text = t('tested', {
    factor: format.factor(calibration.factor),
    low: format.factor(calibration.low),
    high: format.factor(calibration.high),
  });
  return (
    <Tooltip content={text}>
      <span
        tabIndex={0}
        role="img"
        aria-label={text}
        data-tested={calibration.channel}
        className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/70"
      >
        <Mark kind="measured" className="size-3.5" />
      </span>
    </Tooltip>
  );
}

/** On a phone there is no room for the plot as a column, so it goes under the row. */
function PhoneTrack({ frame, row }: { frame: Frame; row: PerformanceRow }) {
  const { columns, ticks, target, table } = frame;
  if (table.view !== 'money' || row.spend <= 0 || row.roas === null) return null;
  return (
    <tr className="relative h-8 @2xl:hidden" aria-hidden>
      <td className="p-0">
        <span className="absolute inset-x-1 top-0 bottom-3 block">
          <RoasTrack row={row} ticks={ticks} target={target} />
        </span>
      </td>
      {/* Empty cells carry the colour of the row under the plot. */}
      {columns.map(({ key, show }) => (
        <td key={key} className={show && SHOW[show]} />
      ))}
    </tr>
  );
}

/** What keeps the sum equal to the revenue of the shop after experiments changed the credit. */
function MovedLine({ frame, row }: { frame: Frame; row: PerformanceRow }) {
  const t = useTranslations('campaigns');
  const key = movedKey(row);
  return (
    <tbody className="border-t" data-row="baseline">
      <tr>
        <th scope="row" className="py-0 ps-4 pe-2 text-start font-normal sm:ps-5">
          <span className="flex min-h-11 min-w-0 items-center gap-2 py-1.5">
            <span className="-ms-1 grid w-5 shrink-0 place-items-center">
              <Mark kind="measured" className="size-3.5" />
            </span>
            <ChannelSign channel="baseline" />
            <span className="min-w-0">
              <span className="block leading-4 font-medium text-balance">{t(key)}</span>
              <Sums frame={frame} row={row} />
            </span>
          </span>
        </th>
        {/* Neither visits nor a curve: this row is a correction, nobody came through it. */}
        <Cells
          frame={frame}
          row={{ ...row, visits: 0, conversionRate: null, dailyRevenue: [], dailySpend: [] }}
        />
      </tr>
    </tbody>
  );
}
