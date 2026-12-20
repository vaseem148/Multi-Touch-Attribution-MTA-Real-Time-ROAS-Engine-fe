'use client';

import { FastForwardIcon, LoaderCircleIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ChartFrame } from '@/components/charts/chart-frame';
import { IntervalPlot } from '@/components/charts/interval-plot';
import { Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Model, Plan, Simulation } from '@/lib/api/types';
import { gainPerDay } from '@/lib/plans';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';

export interface ModelPlan {
  plan: Plan;
  simulation: Simulation | undefined;
}

/** The plans of several models side by side: what each promises and what it is worth. */
export function ModelsCard({
  plans,
  count,
  chosen,
  onChoose,
  progress,
  error,
  onRunAll,
}: {
  plans: readonly ModelPlan[];
  /** How many plans there will be when all have arrived. */
  count: number;
  chosen: Model;
  onChoose: (model: Model) => void;
  /** Plans lived through so far while all of them run; null when nothing runs. */
  progress: number | null;
  error: unknown;
  onRunAll: () => void;
}) {
  const t = useTranslations('budget.models');
  const tm = useTranslations('models.name');
  const te = useTranslations('evidence');
  const format = useFormat();
  const { workspace, canEdit } = useWorkspace();
  const money = (value: number) => format.money(value, { signed: true, digits: 0 });
  const left = plans.some((item) => !item.simulation);
  return (
    <ChartFrame
      title={t('title')}
      note={t('note')}
      table={() => ({
        head: [t('model'), t('promised'), t('judged'), '', t('lived')],
        rows: plans.map(({ plan, simulation }) => ({
          key: plan.model,
          cells: [
            tm(plan.model),
            money(plan.claimedGain),
            money(plan.gain.expected),
            te('range', { low: money(plan.gain.low), high: money(plan.gain.high) }),
            simulation ? money(gainPerDay(simulation)) : '–',
          ],
        })),
      })}
    >
      {plans.length < count ? (
        <Skeleton className="h-80" aria-busy="true" />
      ) : (
        <IntervalPlot
          rows={plans.map(({ plan, simulation }) => ({
            key: plan.model,
            name: tm(plan.model),
            label: (
              <button
                type="button"
                aria-pressed={plan.model === chosen}
                aria-label={t('choose', { model: plan.model, name: tm(plan.model) })}
                onClick={() => onChoose(plan.model)}
                className={cn(
                  'cursor-pointer rounded-sm text-start underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/70',
                  plan.model === chosen ? 'text-money-text' : 'text-foreground',
                )}
              >
                {tm(plan.model)}
              </button>
            ),
            // The calibrated model contains the experiments: its promise is their judgement.
            claim: plan.model === 'calibrated' ? null : plan.claimedGain,
            measured: plan.gain.expected,
            low: plan.gain.low,
            high: plan.gain.high,
            truth: simulation ? gainPerDay(simulation) : null,
          }))}
          words={{
            title: t('figure'),
            axis: t('axis'),
            labels: { claim: t('promised'), measured: t('judged'), truth: t('lived') },
            text: money,
            tick: format.compact,
          }}
        />
      )}
      {workspace.isSimulated && canEdit && left ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={onRunAll}
            disabled={progress !== null || plans.length < count}
            data-action="live-through-all"
          >
            {progress === null ? (
              <FastForwardIcon className="rtl:-scale-x-100" aria-hidden />
            ) : (
              <LoaderCircleIcon className="animate-spin" aria-hidden />
            )}
            {progress === null
              ? t('runAll', { count: format.number(count) })
              : t('progress', { done: format.number(progress), all: format.number(count) })}
          </Button>
          <Problem error={error} />
        </div>
      ) : null}
    </ChartFrame>
  );
}
