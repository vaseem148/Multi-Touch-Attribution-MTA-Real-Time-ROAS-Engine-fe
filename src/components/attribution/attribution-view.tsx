'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { NewShop } from '@/components/new-shop';
import { PageHeader, QueryView } from '@/components/states';
import { Skeleton } from '@/components/ui/skeleton';
import { Segmented } from '@/components/ui/tabs';
import type { Model, ModelsReport } from '@/lib/api/types';
import { periodQuery } from '@/lib/filters';
import { useModels } from '@/lib/queries';
import { useUrlState } from '@/lib/url-state';
import { useFilters } from '@/lib/use-filters';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';
import { MatrixCard } from './matrix-card';
import { ProofCard } from './proof-card';
import { RankingCard } from './ranking-card';
import { TracksCard } from './tracks-card';
import { TrainingCard } from './training-card';
import { Verdict } from './verdict';

type Scope = 'graded' | 'period';

/**
 * Which days are compared. A simulated shop starts with all days whose truth is known, because only
 * those can be graded. Choosing another period in the header switches to it.
 */
function useScope() {
  const { workspace } = useWorkspace();
  const { params, patch } = useUrlState();
  const { period } = useFilters();
  const key = JSON.stringify(period);
  const last = useRef(key);
  useEffect(() => {
    if (last.current === key) return;
    last.current = key;
    patch({ scope: 'period' });
  }, [key, patch]);
  const scope: Scope =
    !workspace.isSimulated || params.get('scope') === 'period' ? 'period' : 'graded';
  return {
    scope,
    setScope: (next: Scope) => patch({ scope: next === 'period' ? next : null }),
    query: scope === 'period' ? periodQuery(period) : {},
  };
}

const hasOrders = (report: ModelsReport) =>
  Object.values(report.revenue).some((amounts) =>
    Object.values(amounts).some((value) => value > 0),
  );

export function AttributionView() {
  const t = useTranslations('attribution');
  const tc = useTranslations('common');
  const format = useFormat();
  const { workspace } = useWorkspace();
  const { scope, setScope, query } = useScope();
  const models = useModels(query);
  const report = models.data;
  const empty = report && !hasOrders(report);
  return (
    <>
      <PageHeader
        title={t('title')}
        subtitle={workspace.isSimulated ? t('subtitle') : t('subtitleReal')}
        actions={
          report && !empty ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-[13px] text-muted-foreground">
                {tc('period', format.period(report.period))}
              </span>
              {workspace.isSimulated ? (
                <Segmented
                  label={t('scope.label')}
                  value={scope}
                  onChange={setScope}
                  options={[
                    { value: 'graded', label: t('scope.graded') },
                    { value: 'period', label: t('scope.period') },
                  ]}
                />
              ) : null}
            </div>
          ) : null
        }
      />
      <QueryView query={models} loading={<AttributionSkeleton />}>
        {(data) =>
          empty ? (
            <NewShop title={t('emptyTitle')} body={t('emptyBody')} />
          ) : (
            <AttributionPage report={data} />
          )
        }
      </QueryView>
    </>
  );
}

function AttributionPage({ report }: { report: ModelsReport }) {
  const t = useTranslations('attribution');
  const format = useFormat();
  const [marked, setMarked] = useState<Model | null>(null);
  return (
    <div className="grid grid-cols-1 gap-4">
      {report.truthPeriod && !report.truth ? (
        <p role="status" className="rounded-md border bg-card px-3 py-2 text-[13px] text-pretty">
          {t('scope.unknown', format.period(report.truthPeriod))}
        </p>
      ) : null}
      <Verdict report={report} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.75fr_1fr]">
        <TracksCard report={report} marked={marked} />
        <RankingCard report={report} marked={marked} onMark={setMarked} />
      </div>
      <MatrixCard report={report} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ProofCard calibrations={report.calibrations} />
        <TrainingCard training={report.training} />
      </div>
    </div>
  );
}

function AttributionSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4" aria-busy="true">
      <Skeleton className="h-64 rounded-xl" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.75fr_1fr]">
        <Skeleton className="h-[34rem] rounded-xl" />
        <Skeleton className="h-[34rem] rounded-xl" />
      </div>
    </div>
  );
}
