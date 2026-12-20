'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ChannelLabel, useChannelName } from '@/components/channel';
import { ChartFrame, TooltipRow } from '@/components/charts/chart-frame';
import { Mark, type MarkKind, MarkLegend } from '@/components/charts/marks';
import type { Model, ModelsReport } from '@/lib/api/types';
import { type Track, tracksOf } from '@/lib/attribution';
import { niceTicks } from '@/lib/charts/scale';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

/**
 * One line per channel with every opinion about its revenue on it. The eight click models stand
 * close together; the truth stands where they do not.
 */
export function TracksCard({ report, marked }: { report: ModelsReport; marked: Model | null }) {
  const t = useTranslations('attribution.tracks');
  const tc = useTranslations('charts');
  const tm = useTranslations('models.name');
  const name = useChannelName();
  const format = useFormat();
  const tracks = tracksOf(report);
  const values = tracks.flatMap((track) => [
    ...track.clicks.map((click) => click.value),
    track.calibrated ?? 0,
    track.truth ?? 0,
    track.claim ?? 0,
  ]);
  const ticks = niceTicks(0, Math.max(...values, 1), 5);
  const most = ticks.at(-1) ?? 1;
  const legend: { kind: MarkKind; label: string }[] = [
    { kind: 'click', label: t('clicks') },
    { kind: 'money', label: t('calibrated') },
    ...(report.truth ? [{ kind: 'truth' as const, label: t('truth') }] : []),
    { kind: 'claim', label: t('claim') },
  ];

  return (
    <ChartFrame
      title={t('title')}
      note={t(report.truth ? 'note' : 'noteReal', { currency: format.currency })}
      table={() => ({
        head: [
          tc('channel'),
          ...(report.truth ? [t('truth')] : []),
          t('calibrated'),
          ...(tracks[0]?.clicks.map((click) => tm(click.model)) ?? []),
          t('claim'),
        ],
        rows: tracks.map((track) => ({
          key: track.channel,
          cells: [
            name(track.channel),
            ...(report.truth ? [format.money(track.truth)] : []),
            format.money(track.calibrated),
            ...track.clicks.map((click) => format.money(click.value)),
            format.money(track.claim),
          ],
        })),
      })}
    >
      <MarkLegend items={legend} className="mb-4" />
      <ul>
        {tracks.map((track, index) => (
          <TrackRow
            key={track.channel}
            track={track}
            ticks={ticks}
            most={most}
            marked={marked}
            above={index > tracks.length - 5}
          />
        ))}
      </ul>
      <div className="grid gap-x-4 sm:grid-cols-[11rem_1fr]" aria-hidden>
        <span className="hidden sm:block" />
        <div dir="ltr" className="relative h-5">
          {ticks.map((tick, index) => (
            <span
              key={tick}
              className={cn(
                'absolute top-1 -translate-x-1/2 text-[11px] whitespace-nowrap text-muted-foreground tabular',
                index === 0 && 'translate-x-0',
                index === ticks.length - 1 && '-translate-x-full',
              )}
              style={{ left: `${(tick / most) * 100}%` }}
            >
              {format.compact(tick)}
            </span>
          ))}
        </div>
      </div>
    </ChartFrame>
  );
}

function TrackRow({
  track,
  ticks,
  most,
  marked,
  above,
}: {
  track: Track;
  ticks: readonly number[];
  most: number;
  marked: Model | null;
  above: boolean;
}) {
  const t = useTranslations('attribution.tracks');
  const tm = useTranslations('models.name');
  const name = useChannelName();
  const format = useFormat();
  const [open, setOpen] = useState(false);
  const at = (value: number) => `${(value / most) * 100}%`;
  const clicks = track.clicks.map((click) => click.value);
  const [low, high] = [Math.min(...clicks), Math.max(...clicks)];
  const { truth, calibrated, claim } = track;
  const cluster = t('range', { low: format.money(low), high: format.money(high) });
  const gap =
    truth === null || (truth >= low && truth <= high)
      ? null
      : truth > high
        ? [high, truth]
        : [truth, low];
  const spoken = [
    truth === null ? null : `${t('truth')}: ${format.money(truth)}`,
    calibrated === null ? null : `${t('calibrated')}: ${format.money(calibrated)}`,
    `${t('clicks')}: ${cluster}`,
    claim === null ? null : `${t('claim')}: ${format.money(claim)}`,
  ];
  return (
    <li
      data-track={track.channel}
      className="relative grid items-center gap-x-4 sm:grid-cols-[11rem_1fr]"
    >
      <ChannelLabel channel={track.channel} className="pt-2 text-sm font-medium sm:pt-0" />
      <div
        dir="ltr"
        tabIndex={0}
        role="img"
        aria-label={`${name(track.channel)}. ${spoken.filter(Boolean).join('. ')}`}
        className="relative h-11 rounded-sm outline-none hover:bg-secondary/40 focus-visible:ring-2 focus-visible:ring-ring/70"
        onPointerEnter={() => setOpen(true)}
        onPointerLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {ticks.map((tick) => (
          <span
            key={tick}
            className={cn('absolute inset-y-0 w-px', tick === 0 ? 'bg-axis' : 'bg-grid')}
            style={{ left: at(tick) }}
          />
        ))}
        {gap ? (
          <span
            className="absolute top-1/2 border-t-[1.5px] border-dotted border-truth/70"
            style={{ left: at(gap[0]), right: `calc(100% - ${at(gap[1])})` }}
          />
        ) : null}
        <span
          className="absolute top-1/2 h-5 -translate-y-1/2 rounded-[3px] bg-click/20"
          style={{ left: at(low), right: `calc(100% - ${at(high)})` }}
        />
        {track.clicks.map((click) => (
          <span
            key={click.model}
            className={cn(
              'absolute top-1/2 -translate-1/2 rounded-full transition-all',
              marked === click.model ? 'z-10 h-8 w-1 bg-foreground' : 'h-5 w-[2px] bg-click',
              marked && marked !== 'calibrated' && marked !== click.model && 'opacity-45',
            )}
            style={{ left: at(click.value) }}
          />
        ))}
        {claim === null ? null : <TrackMark kind="claim" left={at(claim)} />}
        {calibrated === null ? null : (
          <TrackMark kind="money" left={at(calibrated)} big={marked === 'calibrated'} />
        )}
        {truth === null ? null : <TrackMark kind="truth" left={at(truth)} />}
      </div>
      {open ? (
        <div
          role="status"
          className={cn(
            'pointer-events-none absolute end-0 z-20 w-72 rounded-lg border bg-popover px-3 py-2 text-xs shadow-xl shadow-black/25',
            above ? 'bottom-full' : 'top-full',
          )}
        >
          <p className="mb-1.5 font-semibold">{name(track.channel)}</p>
          <ul>
            {truth === null ? null : (
              <TooltipRow
                sign={<Mark kind="truth" surface="var(--popover)" />}
                label={t('truth')}
                value={format.money(truth)}
              />
            )}
            {calibrated === null ? null : (
              <TooltipRow
                sign={<Mark kind="money" />}
                label={t('calibrated')}
                value={format.money(calibrated)}
              />
            )}
            {claim === null ? null : (
              <TooltipRow
                sign={<Mark kind="claim" surface="var(--popover)" />}
                label={t('claim')}
                value={format.money(claim)}
              />
            )}
          </ul>
          <ul className="mt-1.5 grid grid-cols-2 gap-x-4 border-t pt-1.5">
            {track.clicks.map((click) => (
              <li key={click.model} className="flex justify-between gap-2 leading-5">
                <span className="truncate text-muted-foreground">{tm(click.model)}</span>
                <span className="tabular">{format.compact(click.value)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

function TrackMark({ kind, left, big }: { kind: MarkKind; left: string; big?: boolean }) {
  return (
    <span className="absolute top-1/2 -translate-1/2" style={{ left }}>
      <Mark
        kind={kind}
        className={cn('size-[19px] transition-transform', big && 'scale-135')}
        surface="var(--card)"
      />
    </span>
  );
}
