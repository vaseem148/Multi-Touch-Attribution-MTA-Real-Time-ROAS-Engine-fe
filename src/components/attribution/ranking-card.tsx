'use client';

import { useTranslations } from 'next-intl';
import { Mark } from '@/components/charts/marks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import { type Model, MODELS, type ModelsReport } from '@/lib/api/types';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';

/** Models by the share of revenue they give to what really caused it. */
export function RankingCard({
  report,
  marked,
  onMark,
}: {
  report: ModelsReport;
  marked: Model | null;
  onMark: (model: Model | null) => void;
}) {
  const t = useTranslations('attribution.ranking');
  const tm = useTranslations('models');
  const tp = useTranslations('attribution.proof');
  const format = useFormat();
  const { workspace } = useWorkspace();
  const { accuracy } = report;
  const ranking = MODELS.flatMap((model) => {
    const value = accuracy?.[model];
    return value === undefined ? [] : [{ model, value }];
  }).sort((a, b) => b.value - a.value);
  return (
    <Card className="flex flex-col">
      <CardHeader title={t('title')} note={accuracy ? t('note') : undefined} />
      <CardContent className="flex flex-1 flex-col">
        {ranking.length ? (
          <ol
            className="flex flex-1 flex-col justify-between gap-1"
            onPointerLeave={() => onMark(null)}
          >
            {ranking.map(({ model, value }) => {
              const tested = model === 'calibrated';
              return (
                <li key={model}>
                  <button
                    type="button"
                    data-rank={model}
                    aria-pressed={marked === model}
                    title={tm(`short.${model}`)}
                    onPointerEnter={() => onMark(model)}
                    onFocus={() => onMark(model)}
                    onBlur={() => onMark(null)}
                    onClick={() => onMark(model)}
                    className="w-full cursor-pointer rounded-md px-2 py-1.5 text-start transition-colors outline-none hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring/70"
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="flex items-center gap-1.5 text-sm font-medium">
                        {tested ? <Mark kind="money" className="size-3.5" /> : null}
                        {tm(`name.${model}`)}
                      </span>
                      <span
                        className={cn(
                          'text-sm font-semibold tabular',
                          tested && 'text-base text-money-text',
                        )}
                      >
                        {format.percent(value)}
                      </span>
                    </span>
                    <span className="mt-1.5 block h-1.5 rounded-full bg-secondary" aria-hidden>
                      <span
                        className={cn(
                          'block h-full rounded-full',
                          tested ? 'bg-money' : marked === model ? 'bg-foreground' : 'bg-click',
                        )}
                        style={{ width: `${value * 100}%` }}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="my-auto grid justify-items-center gap-4 py-10 text-center">
            <Mark kind="truth" className="size-8" surface="var(--card)" />
            <p className="max-w-sm text-sm leading-relaxed text-pretty text-muted-foreground">
              {workspace.isSimulated ? t('hidden') : t('real')}
            </p>
            {workspace.isSimulated ? null : (
              <Button asChild variant="outline">
                <Link href="/experiments">{tp('plan')}</Link>
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
