'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ChannelLabel } from '@/components/channel';
import { ChartFrame } from '@/components/charts/chart-frame';
import { WaterfallChart } from '@/components/charts/waterfall-chart';
import { ErrorState } from '@/components/states';
import { Skeleton } from '@/components/ui/skeleton';
import type { Explain } from '@/lib/api/types';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { type Cause, CAUSES, waterfallOf } from '@/lib/waterfall';

const MOVERS = 4;

export function ExplainCard({ query }: { query: UseQueryResult<Explain> }) {
  if (query.isError && !query.data)
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data) return <Skeleton className="h-96 rounded-xl" aria-busy="true" />;
  return <Explained explain={query.data} faded={query.isPlaceholderData} />;
}

function Explained({ explain, faded }: { explain: Explain; faded: boolean }) {
  const t = useTranslations('overview.explain');
  const tc = useTranslations('charts');
  const format = useFormat();
  const { roasBefore, roasAfter, effects } = explain;
  const names: Record<Cause, string> = {
    budgetMix: t('budgetMix'),
    conversionRate: t('conversionRate'),
    orderValue: t('orderValue'),
    clickPrice: t('clickPrice'),
    other: t('other'),
  };
  const known = roasBefore !== null && roasAfter !== null;
  const steps = known ? waterfallOf(roasBefore, effects) : [];
  const movers = [...effects]
    .sort((a, b) => Math.abs(b.total) - Math.abs(a.total))
    .slice(0, MOVERS)
    .filter((effect) => Math.abs(effect.total) >= 0.005);
  return (
    <ChartFrame
      className={cn('transition-opacity', faded && 'opacity-60')}
      title={t('title')}
      note={known ? (roasAfter >= roasBefore ? t('up') : t('down')) : t('note')}
      table={() => ({
        head: [tc('channel'), ...CAUSES.map((cause) => names[cause]), t('total')],
        rows: effects.map((effect) => ({
          key: effect.channel,
          cells: [
            <ChannelLabel key={effect.channel} channel={effect.channel} size="sm" />,
            ...CAUSES.map((cause) => format.signed(effect[cause], 2)),
            format.signed(effect.total, 2),
          ],
        })),
      })}
    >
      {known ? (
        <>
          <WaterfallChart
            before={roasBefore}
            after={roasAfter}
            steps={steps}
            names={names}
            labels={{ before: t('before'), after: t('after') }}
            label={t('title')}
          />
          {movers.length ? (
            <div className="mt-4 border-t pt-3.5">
              <p className="mb-2 eyebrow">{t('movers')}</p>
              <ul className="grid grid-cols-1 gap-x-8 gap-y-1.5 sm:grid-cols-2">
                {movers.map((effect) => (
                  <li
                    key={effect.channel}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <ChannelLabel channel={effect.channel} size="sm" />
                    <span
                      className={cn(
                        'font-medium tabular',
                        effect.total >= 0 ? 'text-good' : 'text-critical',
                      )}
                    >
                      {format.signed(effect.total, 2)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : (
        <p className="py-10 text-center text-sm text-muted-foreground">{t('none')}</p>
      )}
    </ChartFrame>
  );
}
