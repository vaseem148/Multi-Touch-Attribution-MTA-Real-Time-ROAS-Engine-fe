'use client';

import { useTranslations } from 'next-intl';
import { ChartFrame, Legend } from '@/components/charts/chart-frame';
import { TimeChart } from '@/components/charts/time-chart';
import type { TrackingHealth } from '@/lib/api/types';
import { niceTicks } from '@/lib/charts/scale';
import { gapsOf } from '@/lib/events';
import { intlLocale, TIME_ZONE } from '@/lib/format';
import { useFormat } from '@/lib/use-format';

/** A gap shorter than this many hours is marked, but has no room for its name. */
const NAMED_GAP = 8;

/** Two charts with the same hours: visits that stop while orders go on show a missing snippet. */
export function HoursCard({ hours }: { hours: TrackingHealth['hours'] }) {
  const t = useTranslations('health.hours');
  const format = useFormat();
  const short = new Intl.DateTimeFormat(intlLocale(format.locale), {
    timeZone: TIME_ZONE,
    weekday: 'short',
    hour: 'numeric',
  });
  const points = hours.map(({ hour }) => ({
    key: hour,
    title: format.dateTime(hour),
    label: short.format(new Date(hour)),
  }));
  const bands = gapsOf(hours).map(({ from, to }) => ({
    from,
    to,
    label: to - from >= NAMED_GAP ? t('gap') : '',
    color: 'var(--warning)',
  }));
  const charts = [
    { key: 'visits', color: 'var(--click)', height: 170 },
    { key: 'orders', color: 'var(--money)', height: 130 },
  ] as const;
  // Both axes get labels of the same width, so one hour stands at the same place in both charts.
  const longest = Math.max(
    ...charts.map(({ key }) => {
      const top = niceTicks(0, Math.max(1, ...hours.map((hour) => hour[key])), 3, true).at(-1);
      return format.number(top).length;
    }),
  );
  const axis = (value: number) => format.number(value).padStart(longest, '\u2007');
  return (
    <ChartFrame
      title={t('title')}
      note={t('note')}
      table={() => ({
        head: [t('hour'), t('visits'), t('orders')],
        rows: [...hours].reverse().map((hour) => ({
          key: hour.hour,
          cells: [
            format.dateTime(hour.hour),
            format.number(hour.visits),
            format.number(hour.orders),
          ],
        })),
      })}
    >
      {hours.some((hour) => hour.visits || hour.orders) ? (
        <div className="grid grid-cols-1 gap-3">
          {charts.map(({ key, color, height }) => (
            <div key={key}>
              <Legend items={[{ key, label: t(key), color, shape: 'area' }]} className="mb-0" />
              <TimeChart
                points={points}
                series={[
                  {
                    key,
                    label: t(key),
                    color,
                    values: hours.map((hour) => hour[key]),
                    shape: 'columns',
                  },
                ]}
                bands={key === 'visits' ? bands : []}
                format={format.number}
                axis={axis}
                label={t(key)}
                height={height}
                axisGap={84}
                whole
              />
            </div>
          ))}
        </div>
      ) : (
        <p className="grid h-40 place-items-center text-sm text-muted-foreground">{t('none')}</p>
      )}
    </ChartFrame>
  );
}
