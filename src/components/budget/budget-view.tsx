'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { NewShop } from '@/components/new-shop';
import { ErrorState, PageHeader, QueryView } from '@/components/states';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api/client';
import { type Applied, type Curves, type Model, MODELS, type Plan } from '@/lib/api/types';
import { useDebounced } from '@/lib/hooks/use-debounced';
import { type Bounds, limitsOf, planSpend } from '@/lib/plans';
import {
  type PlanRequest,
  useCalibrations,
  useCurves,
  usePlan,
  usePlans,
  useWsMutation,
} from '@/lib/queries';
import { useFilters } from '@/lib/use-filters';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';
import { CurvesCard } from './curves-card';
import { ModelsCard } from './models-card';
import { PlanCard } from './plan-card';
import { RaceCard } from './race-card';
import { useLived } from './use-lived';
import { WorthCard } from './worth-card';

export function BudgetView() {
  const t = useTranslations('budget');
  const { model } = useFilters();
  const query = useCurves(model);
  return (
    <>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <QueryView query={query} loading={<BudgetSkeleton />}>
        {(curves) =>
          curves.curves.length ? (
            <Planner curves={curves} model={model} />
          ) : (
            <NewShop title={t('emptyTitle')} body={t('emptyBody')} />
          )
        }
      </QueryView>
    </>
  );
}

/** A few that differ, so the comparison stays readable. The chosen one is always among them. */
const COMPARED: readonly Model[] = [
  'first_touch',
  'last_touch',
  'linear',
  'markov',
  'shapley',
  'calibrated',
];

function Planner({ curves, model }: { curves: Curves; model: Model }) {
  const t = useTranslations('budget.use');
  const format = useFormat();
  const { workspaceId } = useWorkspace();
  const { set } = useFilters();
  const [share, setShare] = useState(1);
  const [bounds, setBounds] = useState<Readonly<Record<string, Bounds>>>({});
  const now = Object.fromEntries(curves.curves.map((curve) => [curve.channel, curve.spend]));
  // As text, so that a slider which comes back to the same place does not ask again.
  const asked = useDebounced(
    JSON.stringify({
      total: share === 1 ? null : Math.round(curves.total * share * 100) / 100,
      limits: limitsOf(now, bounds),
    } satisfies Omit<PlanRequest, 'model'>),
    250,
  );
  const request = JSON.parse(asked) as Omit<PlanRequest, 'model'>;
  const query = usePlan({ ...request, model });
  const compared = MODELS.filter((item) => item === model || COMPARED.includes(item));
  const plans = usePlans(compared, request, query.isSuccess).flatMap((item) =>
    item.data ? [item.data] : [],
  );
  const lived = useLived(curves.last);
  const tested = new Set(useCalibrations().data?.map((item) => item.channel));
  const use = useWsMutation(
    (plan: Plan) =>
      api<Applied>(`/workspaces/${workspaceId}/budget/apply`, {
        method: 'POST',
        body: { spend: planSpend(plan) },
      }),
    ['alerts'],
  );

  if (query.isError && !query.data)
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data) return <BudgetSkeleton />;
  const plan = query.data;
  return (
    <div
      className="grid grid-cols-1 gap-4"
      data-plan-model={query.isPlaceholderData ? 'loading' : plan.model}
    >
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.75fr_1fr]">
        <PlanCard
          curves={curves}
          plan={plan}
          tested={tested}
          share={share}
          onShare={setShare}
          bounds={bounds}
          onBounds={(channel, next) => setBounds((before) => ({ ...before, [channel]: next }))}
        />
        <WorthCard
          plan={plan}
          untested={plan.rows.filter((row) => !tested.has(row.channel)).length}
          onUse={async () => {
            const { start } = await use.mutateAsync(plan);
            toast.success(t('done', { date: format.date(start) }));
          }}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <RaceCard
          plan={plan}
          simulation={lived.resultOf(plan)}
          running={lived.one.isPending || lived.all.isPending}
          error={lived.one.error}
          onRun={() => lived.one.mutate(plan)}
        />
        <ModelsCard
          plans={plans.map((item) => ({ plan: item, simulation: lived.resultOf(item) }))}
          count={compared.length}
          chosen={model}
          onChoose={(next) => set({ model: next })}
          progress={lived.progress}
          error={lived.all.error}
          onRunAll={() => lived.all.mutate(plans)}
        />
      </div>
      <CurvesCard curves={curves} plan={plan} />
    </div>
  );
}

function BudgetSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4" aria-busy="true">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.75fr_1fr]">
        <Skeleton className="h-[36rem] rounded-xl" />
        <Skeleton className="h-[36rem] rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  );
}
