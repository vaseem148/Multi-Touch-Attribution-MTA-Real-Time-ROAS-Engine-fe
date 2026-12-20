'use client';

import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type PointerEvent, useState } from 'react';
import { ChannelLabel, useChannelName } from '@/components/channel';
import { DataTable, useChartView } from '@/components/charts/chart-frame';
import { Card, CardHeader } from '@/components/ui/card';
import type { Curves, Plan, ResponseCurve } from '@/lib/api/types';
import { channelColor } from '@/lib/channels';
import { niceTicks } from '@/lib/charts/scale';
import { type CurveScale, revenueAt, scaleOf } from '@/lib/plans';
import { useFormat } from '@/lib/use-format';

/** Response curves as small multiples on one scale, each with all the others behind it. */
export function CurvesCard({ curves, plan }: { curves: Curves; plan: Plan }) {
  const t = useTranslations('budget.curves');
  const format = useFormat();
  const name = useChannelName();
  const { view, toggle } = useChartView();
  const sorted = [...curves.curves].sort((a, b) => b.spend - a.spend);
  const raw = scaleOf(sorted);
  const scale: CurveScale = {
    spend: niceTicks(0, raw.spend, 3).at(-1) ?? raw.spend,
    revenue: niceTicks(0, raw.revenue, 3).at(-1) ?? raw.revenue,
  };
  const planned = new Map(plan.rows.map((row) => [row.channel, row.plan]));
  return (
    <Card>
      <CardHeader title={t('title')} note={t('note')} actions={toggle} />
      {view === 'table' ? (
        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          <DataTable
            data={{
              head: ['', t('spend'), t('revenue'), t('average'), t('effect'), ''],
              rows: sorted.map((curve) => ({
                key: curve.channel,
                cells: [
                  name(curve.channel),
                  format.money(curve.spend),
                  format.money(curve.revenue),
                  format.ratio(curve.average),
                  t('effectValue', { value: format.ratio(curve.elasticity) }),
                  t('error', { value: format.ratio(curve.elasticityError) }),
                ],
              })),
            }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-b-xl border-t bg-border sm:grid-cols-2 xl:grid-cols-4">
          {sorted.map((curve) => (
            <CurvePanel
              key={curve.channel}
              curve={curve}
              others={sorted}
              scale={scale}
              plan={planned.get(curve.channel) ?? null}
            />
          ))}
          <HowToRead />
        </div>
      )}
    </Card>
  );
}

function HowToRead() {
  const t = useTranslations('budget.curves');
  return (
    <div className="bg-card p-4 sm:p-5">
      <p className="text-sm font-semibold">{t('howTitle')}</p>
      <p className="mt-1.5 text-[13px] leading-5 text-pretty text-muted-foreground">{t('how')}</p>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border-2 border-foreground" aria-hidden />
          {t('today')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-money" aria-hidden />
          {t('plan')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-axis" aria-hidden />
          {t('others')}
        </li>
      </ul>
    </div>
  );
}

function CurvePanel({
  curve,
  others,
  scale,
  plan,
}: {
  curve: ResponseCurve;
  others: readonly ResponseCurve[];
  scale: CurveScale;
  plan: number | null;
}) {
  const t = useTranslations('budget.curves');
  const format = useFormat();
  const name = useChannelName()(curve.channel);
  const [active, setActive] = useState<number | null>(null);
  const x = (spend: number) => (spend / scale.spend) * 100;
  const y = (revenue: number) => 100 - (revenue / scale.revenue) * 100;
  const path = (points: ResponseCurve['points']) =>
    points
      .map((point, index) => `${index ? 'L' : 'M'}${x(point.spend)},${y(point.revenue)}`)
      .join('');
  const last = curve.points.length - 1;
  const locate = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const spend = ((event.clientX - box.left) / box.width) * scale.spend;
    const most = curve.points[last]?.spend || 1;
    setActive(Math.min(last, Math.max(0, Math.round((spend / most) * last))));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((at) => Math.min(last, Math.max(0, (at ?? Math.round(last / 2)) + step)));
  };
  const shown = active === null ? null : curve.points[active];
  const { spend, revenue } = shown ?? curve;
  const spot = (value: number) => ({
    left: `${x(value)}%`,
    top: `${y(revenueAt(curve.points, value))}%`,
  });
  const today = t('point', {
    spend: format.money(curve.spend),
    revenue: format.money(curve.revenue),
  });
  return (
    <section className="flex flex-col bg-card p-4 sm:p-5" data-curve={curve.channel}>
      <ChannelLabel channel={curve.channel} className="text-sm font-medium" />
      <p
        className="mt-1 truncate text-xs leading-5 text-muted-foreground tabular"
        aria-live="polite"
      >
        {t('point', { spend: format.money(spend), revenue: format.money(revenue) })}
      </p>
      <div dir="ltr" className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
        <span
          aria-hidden
          className="flex flex-col justify-between text-end text-[11px] leading-none text-muted-foreground tabular"
        >
          <span>{format.compact(scale.revenue)}</span>
          <span>{format.compact(0)}</span>
        </span>
        <div
          tabIndex={0}
          role="group"
          aria-label={`${name}. ${today}`}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onPointerMove={locate}
          onPointerDown={locate}
          onPointerLeave={() => setActive(null)}
          className="relative h-32 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/70"
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            aria-hidden
          >
            <path d="M0,0H100M0,50H100" stroke="var(--grid)" vectorEffect="non-scaling-stroke" />
            <path
              d="M0,0V100H100"
              fill="none"
              stroke="var(--axis)"
              vectorEffect="non-scaling-stroke"
            />
            {others.map((other) =>
              other.channel === curve.channel ? null : (
                <path
                  key={other.channel}
                  d={path(other.points)}
                  fill="none"
                  stroke="var(--axis)"
                  vectorEffect="non-scaling-stroke"
                />
              ),
            )}
            <path
              d={path(curve.points)}
              fill="none"
              stroke={channelColor(curve.channel)}
              strokeWidth={2.5}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {shown ? (
            <span
              aria-hidden
              className="absolute h-full w-px bg-foreground/50"
              style={{ left: `${x(shown.spend)}%` }}
            />
          ) : null}
          <span
            aria-hidden
            className="absolute size-3 -translate-1/2 rounded-full border-2 border-foreground bg-card"
            style={spot(curve.spend)}
          />
          {plan !== null ? (
            <span
              aria-hidden
              className="absolute size-3 -translate-1/2 rounded-full bg-money ring-2 ring-card transition-all duration-500"
              style={spot(plan)}
            />
          ) : null}
        </div>
        <span />
        <span
          aria-hidden
          className="mt-1.5 flex justify-between text-[11px] leading-none text-muted-foreground tabular"
        >
          <span>{format.compact(0)}</span>
          <span>{format.compact(scale.spend)}</span>
        </span>
      </div>
      <p className="mt-3 text-xs leading-4 text-muted-foreground">
        {t('effectLine', {
          value: format.ratio(curve.elasticity),
          error: format.ratio(curve.elasticityError),
        })}
      </p>
    </section>
  );
}
