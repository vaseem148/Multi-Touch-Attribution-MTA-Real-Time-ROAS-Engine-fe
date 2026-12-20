'use client';

import { useTranslations } from 'next-intl';
import { ChannelSign, useChannelName } from '@/components/channel';
import { ChartFrame, Legend } from '@/components/charts/chart-frame';
import { TimeChart } from '@/components/charts/time-chart';
import type { Maturity } from '@/lib/api/types';
import { channelColor } from '@/lib/channels';
import { useFormat } from '@/lib/use-format';

/** How long people take to buy after the visit that earned the credit, per channel. */
export function CurvesCard({ maturity }: { maturity: Maturity }) {
  const t = useTranslations('overview.curves');
  const name = useChannelName();
  const format = useFormat();
  const total = maturity.curves.find((curve) => curve.channel === null);
  const channels = maturity.curves.filter((curve) => curve.channel !== null);
  const days = maturity.curves[0]?.share.length ?? 0;
  const points = Array.from({ length: days }, (_, day) => ({
    key: String(day),
    title: t('after', { count: day }),
    label: format.number(day),
  }));
  const week = total?.share[Math.min(7, days - 1)];
  return (
    <ChartFrame
      title={t('title')}
      note={
        week === undefined
          ? t('note')
          : t('noteWeek', { late: format.percent(Math.max(0, 1 - week)) })
      }
      table={() => ({
        head: [t('daysAfter'), t('all'), ...channels.map((curve) => name(curve.channel ?? ''))],
        rows: points.map((point, day) => ({
          key: point.key,
          cells: [
            point.label,
            format.percent(total?.share[day]),
            ...channels.map((curve) => format.percent(curve.share[day])),
          ],
        })),
      })}
    >
      {days ? (
        <>
          <ul className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <li className="flex items-center gap-2">
              <span className="h-[3px] w-4 rounded-full bg-money" aria-hidden />
              {t('all')}
            </li>
            {channels.map((curve) => (
              <li key={curve.channel} className="flex items-center gap-1.5">
                <ChannelSign channel={curve.channel ?? ''} size="sm" />
                {name(curve.channel ?? '')}
              </li>
            ))}
          </ul>
          <TimeChart
            label={t('title')}
            height={248}
            axisGap={34}
            points={points}
            format={(value) => format.percent(value)}
            series={[
              ...channels.map((curve) => ({
                key: curve.channel ?? '',
                label: name(curve.channel ?? ''),
                color: channelColor(curve.channel ?? ''),
                values: curve.share,
                quiet: true,
              })),
              {
                key: 'all',
                label: t('all'),
                color: 'var(--money)',
                values: total?.share ?? [],
              },
            ]}
          />
          <p className="mt-1 text-center text-xs text-muted-foreground">{t('axis')}</p>
        </>
      ) : (
        <p className="py-10 text-center text-sm text-muted-foreground">{t('none')}</p>
      )}
    </ChartFrame>
  );
}

/** The same forecast, made for past days whose end is known by now. */
export function BacktestCard({ maturity }: { maturity: Maturity }) {
  const t = useTranslations('overview.backtest');
  const tc = useTranslations('charts');
  const format = useFormat();
  const { backtests, errorPredicted, errorNaive } = maturity;
  const series = [
    {
      key: 'actual',
      label: t('actual'),
      color: 'var(--truth)',
      values: backtests.map((test) => test.actual),
    },
    {
      key: 'predicted',
      label: t('predicted'),
      color: 'var(--money)',
      values: backtests.map((test) => test.predicted),
    },
    {
      key: 'naive',
      label: t('naive'),
      color: 'var(--claim)',
      values: backtests.map((test) => test.naive),
      dashed: true,
    },
  ];
  return (
    <ChartFrame
      title={t('title')}
      note={t('note')}
      table={() => ({
        head: [tc('day'), t('actual'), t('predicted'), t('naive')],
        rows: backtests.map((test) => ({
          key: test.day,
          cells: [
            format.dateYear(test.day),
            format.ratio(test.actual),
            format.ratio(test.predicted),
            format.ratio(test.naive),
          ],
        })),
      })}
    >
      {backtests.length > 1 ? (
        <>
          <p className="mb-4 text-lg leading-7 font-medium text-balance">
            {t('result', {
              predicted: format.percent(errorPredicted),
              naive: format.percent(errorNaive),
            })}
          </p>
          <Legend
            items={series.map((item) => ({ ...item, shape: item.dashed ? 'dash' : 'line' }))}
          />
          <TimeChart
            label={t('title')}
            height={222}
            points={backtests.map((test) => ({
              key: test.day,
              title: t('until', { date: format.dateYear(test.day) }),
              label: format.date(test.day),
            }))}
            series={series}
            format={(value) => format.ratio(value)}
            axis={format.ratio}
          />
        </>
      ) : (
        <p className="py-10 text-center text-sm text-muted-foreground">{t('none')}</p>
      )}
    </ChartFrame>
  );
}
