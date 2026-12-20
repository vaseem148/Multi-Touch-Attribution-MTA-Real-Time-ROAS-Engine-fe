'use client';

import { ArrowRightIcon, CopyIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type CSSProperties, useId } from 'react';
import { toast } from 'sonner';
import { ChannelLabel, useChannelName } from '@/components/channel';
import { Mark } from '@/components/charts/marks';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import type { Curves, Plan, PlanRow } from '@/lib/api/types';
import { type Bounds, movedSpend } from '@/lib/plans';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { LimitsPopover, USUAL } from './limits-popover';

export const MOST_SHARE = 1.5;
export const LEAST_SHARE = 0.5;

const COLUMNS =
  'md:grid-cols-[minmax(0,11.5rem)_4.5rem_minmax(7rem,1fr)_5rem_5.5rem_2rem] md:gap-x-3.5';

/** The plan, channel by channel: today, the room it may use, and where the money goes. */
export function PlanCard({
  curves,
  plan,
  tested,
  share,
  onShare,
  bounds,
  onBounds,
}: {
  curves: Curves;
  plan: Plan;
  /** Channels that an experiment has measured, whichever model made the plan. */
  tested: ReadonlySet<string>;
  /** The total as a share of today's: 1 is the same money. */
  share: number;
  onShare: (share: number) => void;
  bounds: Readonly<Record<string, Bounds>>;
  onBounds: (channel: string, bounds: Bounds) => void;
}) {
  const t = useTranslations('budget.plan');
  const tc = useTranslations('common');
  const tm = useTranslations('models.name');
  const format = useFormat();
  const name = useChannelName();
  const id = useId();
  const rows = [...plan.rows].sort((a, b) => b.now - a.now);
  const boundsOf = (channel: string) => bounds[channel] ?? USUAL;
  const top = Math.max(
    2,
    ...rows.map((row) => Math.max(boundsOf(row.channel).high, row.plan / (row.now || 1))),
  );
  const marginal = new Map(curves.curves.map((curve) => [curve.channel, curve.marginal]));
  const moved = movedSpend(rows);

  const copy = async () => {
    const lines = [
      [t('channel'), t('today'), t('plan'), t('change')],
      ...rows.map((row) => [
        name(row.channel),
        row.now.toFixed(2),
        row.plan.toFixed(2),
        `${(row.change * 100).toFixed(0)}%`,
      ]),
    ];
    await navigator.clipboard.writeText(lines.map((line) => line.join('\t')).join('\n'));
    toast.success(t('copied'));
  };

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={t('title', { model: plan.model, name: tm(plan.model) })}
        note={t('note', { period: tc('period', format.period(curves)) })}
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-y bg-background/40 px-4 py-3 sm:px-5">
        <label htmlFor={id} className="text-sm font-medium">
          {t('total')}
        </label>
        <input
          id={id}
          type="range"
          min={LEAST_SHARE * 100}
          max={MOST_SHARE * 100}
          step={5}
          value={Math.round(share * 100)}
          onChange={(event) => onShare(Number(event.target.value) / 100)}
          aria-valuetext={format.money(curves.total * share)}
          data-filter="total"
          className="range min-w-32 flex-1 sm:max-w-72"
          style={
            {
              '--fill': `${((share - LEAST_SHARE) / (MOST_SHARE - LEAST_SHARE)) * 100}%`,
            } as CSSProperties
          }
        />
        <output htmlFor={id} className="text-sm font-semibold tabular">
          {format.money(curves.total * share)}
        </output>
        <span className="text-[13px] text-muted-foreground">
          {share === 1 ? t('same') : t('against', { change: format.change(share - 1) })}
        </span>
        {share !== 1 ? (
          <Button variant="link" size="sm" onClick={() => onShare(1)}>
            {t('reset')}
          </Button>
        ) : null}
      </div>

      <div
        aria-hidden
        className={cn(
          'grid items-end px-4 pt-3 pb-2 text-xs leading-4 text-muted-foreground max-md:hidden sm:px-5',
          COLUMNS,
        )}
      >
        <span>{t('channel')}</span>
        <span className="text-end">{t('today')}</span>
        <span />
        <span className="text-end">{t('plan')}</span>
        <span className="text-end">{t('next', { unit: format.money(1) })}</span>
      </div>
      <ul aria-label={t('table')} className="flex-1 divide-y border-t max-md:border-t-0">
        {rows.map((row) => (
          <Row
            key={row.channel}
            row={row}
            tested={tested.has(row.channel)}
            top={top}
            marginal={marginal.get(row.channel) ?? null}
            bounds={boundsOf(row.channel)}
            onBounds={(next) => onBounds(row.channel, next)}
          />
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-4 py-2.5 sm:px-5">
        <p className="text-[13px] text-muted-foreground" data-moved={Math.round(moved)}>
          {moved < 1 ? t('nothing') : t('moved', { amount: format.money(moved) })}
        </p>
        <Button variant="ghost" size="sm" onClick={() => void copy()} data-action="copy-plan">
          <CopyIcon aria-hidden />
          {t('copy')}
        </Button>
      </div>
    </Card>
  );
}

function Row({
  row,
  tested,
  top,
  marginal,
  bounds,
  onBounds,
}: {
  row: PlanRow;
  tested: boolean;
  top: number;
  marginal: number | null;
  bounds: Bounds;
  onBounds: (bounds: Bounds) => void;
}) {
  const t = useTranslations('budget.plan');
  const format = useFormat();
  const name = useChannelName()(row.channel);
  return (
    <li
      data-plan={row.channel}
      className={cn(
        'grid grid-cols-[minmax(0,1fr)_auto_2rem] items-center gap-x-3 gap-y-1.5 px-4 py-2.5 sm:px-5',
        COLUMNS,
      )}
    >
      <div className="min-w-0">
        <ChannelLabel channel={row.channel} className="text-sm font-medium" />
        <span
          className="mt-0.5 flex items-center gap-1 ps-8 text-xs leading-4 text-muted-foreground"
          title={t(tested ? 'testedHint' : 'untestedHint')}
        >
          {tested ? <Mark kind="measured" className="-ms-0.5 size-3.5" /> : null}
          {t(tested ? 'tested' : 'untested')}
        </span>
      </div>
      <p className="text-end text-sm text-muted-foreground tabular max-md:hidden">
        {format.money(row.now)}
      </p>
      <div className="max-md:order-4 max-md:col-span-3">
        <Track share={row.plan / (row.now || 1)} bounds={bounds} top={top} />
        <p className="mt-1 flex justify-between text-xs text-muted-foreground tabular md:hidden">
          <span>
            {t('today')} {format.money(row.now)}
          </span>
          <span>
            {t('next', { unit: format.money(1) })} {format.ratio(marginal)}{' '}
            <ArrowRightIcon className="inline size-3 rtl:-scale-x-100" aria-hidden />{' '}
            {format.ratio(row.marginalPlan)}
          </span>
        </p>
      </div>
      <p className="text-end tabular">
        <span className="block text-sm font-semibold">{format.money(row.plan)}</span>
        <span className="block text-xs text-muted-foreground">{format.change(row.change)}</span>
      </p>
      <p className="flex items-center justify-end gap-1 text-[13px] tabular max-md:hidden">
        <span className="sr-only">
          {t('nextFromTo', { from: format.ratio(marginal), to: format.ratio(row.marginalPlan) })}
        </span>
        <span aria-hidden className="text-muted-foreground">
          {format.ratio(marginal)}
        </span>
        <ArrowRightIcon className="size-3 text-muted-foreground rtl:-scale-x-100" aria-hidden />
        <span aria-hidden>{format.ratio(row.marginalPlan)}</span>
      </p>
      <LimitsPopover
        channel={row.channel}
        name={name}
        today={row.now}
        bounds={bounds}
        onChange={onBounds}
      />
    </li>
  );
}

/** The room of a channel as a band, today's budget as a stroke, and the plan as a gold dot. */
function Track({ share, bounds, top }: { share: number; bounds: Bounds; top: number }) {
  const at = (value: number) => `${(Math.min(value, top) / top) * 100}%`;
  const [low, high] = [Math.min(bounds.low, bounds.high), Math.max(bounds.low, bounds.high)];
  return (
    <span aria-hidden className="relative block h-5">
      <span className="absolute inset-x-0 top-1/2 h-px bg-grid" />
      <span
        className="absolute top-1/2 h-2.5 min-w-0.5 -translate-y-1/2 rounded-full bg-secondary transition-all duration-300"
        style={{ insetInlineStart: at(low), width: at(high - low) }}
      />
      <span
        className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-money/60 transition-all duration-500"
        style={{ insetInlineStart: at(Math.min(1, share)), width: at(Math.abs(share - 1)) }}
      />
      <span
        className="absolute inset-y-0.5 -ms-px w-0.5 bg-muted-foreground"
        style={{ insetInlineStart: at(1) }}
      />
      <span
        className="absolute top-1/2 -ms-1.5 size-3 -translate-y-1/2 rounded-full bg-money ring-2 ring-card transition-all duration-500"
        style={{ insetInlineStart: at(share) }}
      />
    </span>
  );
}
