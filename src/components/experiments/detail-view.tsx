'use client';

import { useMutation } from '@tanstack/react-query';
import { ArrowLeftIcon, PlayIcon, RefreshCwIcon, SquareIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { ChannelLabel, useChannelName, useRegionName } from '@/components/channel';
import { ConfirmButton } from '@/components/confirm';
import { Locked, PageHeader, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from '@/i18n/navigation';
import type { Experiment } from '@/lib/api/types';
import { useProblem } from '@/lib/errors';
import { addDays, LEAST_DAYS, plannedWeeks, progressOf } from '@/lib/experiments';
import { useExperiment } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { CreditCard } from './credit-card';
import { MapCard, NumbersCard, PlacebosCard } from './facts-cards';
import { DayBar, StatusBadge, useToday } from './parts';
import { AddedCard, SalesCard } from './sales-cards';
import { useExperimentActions } from './use-actions';
import { VerdictCard } from './verdict-card';

export function ExperimentView({ id }: { id: string }) {
  const t = useTranslations('experiments.detail');
  const query = useExperiment(id);
  return (
    <>
      <Link
        href="/experiments"
        className="mb-3 inline-flex items-center gap-1.5 rounded-sm text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/70"
      >
        <ArrowLeftIcon className="size-3.5 rtl:-scale-x-100" aria-hidden />
        {t('back')}
      </Link>
      <QueryView
        query={query}
        loading={
          <div className="grid gap-4" aria-busy="true">
            <Skeleton className="h-16 max-w-xl rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
            <Skeleton className="h-96 rounded-xl" />
          </div>
        }
      >
        {(test) => <ExperimentPage test={test} />}
      </QueryView>
    </>
  );
}

function ExperimentPage({ test }: { test: Experiment }) {
  const { result } = test;
  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <bdi>{test.name}</bdi>
            </span>
            <StatusBadge status={test.status} />
          </span>
        }
        subtitle={
          <>
            <ChannelLabel channel={test.channel} size="sm" className="me-3 align-middle" />
            {test.hypothesis ? <bdi>{test.hypothesis}</bdi> : null}
          </>
        }
        actions={<Actions test={test} />}
      />
      <div className="grid grid-cols-1 gap-4">
        {result ? (
          <>
            <VerdictCard test={test} result={result} />
            <CreditCard test={test} result={result} />
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.9fr_1fr]">
              <SalesCard test={test} result={result} />
              <AddedCard test={test} result={result} />
            </div>
            <div
              className={cn(
                'grid grid-cols-1 items-start gap-4 lg:grid-cols-2',
                Object.keys(result.placebos).length > 0 && 'xl:grid-cols-3',
              )}
            >
              <MapCard test={test} />
              <PlacebosCard result={result} />
              <NumbersCard result={result} />
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            <Waiting test={test} />
            <MapCard test={test} />
          </div>
        )}
      </div>
    </>
  );
}

function Actions({ test }: { test: Experiment }) {
  const t = useTranslations('experiments.detail');
  const { canEdit } = useWorkspace();
  const actions = useExperimentActions(test);
  const problem = useProblem();
  const today = useToday();
  const read = useMutation({
    mutationFn: actions.read,
    onError: (error) => toast.error(problem(error)),
  });
  if (!canEdit) return null;
  const progress = progressOf(test, today);
  const readable = test.status !== 'draft' && (progress?.done ?? 0) >= LEAST_DAYS;
  return (
    <>
      {test.status === 'draft' ? (
        <ConfirmButton
          action="delete-experiment"
          variant="ghost"
          confirmVariant="destructive"
          title={t('remove.title')}
          body={t('remove.body')}
          confirm={t('remove.action')}
          onConfirm={actions.remove}
        >
          <Trash2Icon aria-hidden />
          {t('remove.action')}
        </ConfirmButton>
      ) : null}
      {readable ? (
        <Button
          variant="outline"
          data-action="read-result"
          disabled={read.isPending}
          onClick={() => read.mutate()}
        >
          <RefreshCwIcon className={cn(read.isPending && 'animate-spin')} aria-hidden />
          {t('read.action')}
        </Button>
      ) : null}
      {test.status === 'running' ? (
        <ConfirmButton
          action="stop-experiment"
          title={t('stop.title')}
          body={t('stop.body')}
          confirm={t('stop.action')}
          confirmVariant="destructive"
          onConfirm={actions.stop}
        >
          <SquareIcon aria-hidden />
          {t('stop.action')}
        </ConfirmButton>
      ) : null}
    </>
  );
}

/** What a test without a result is waiting for, and what can be done now. */
function Waiting({ test }: { test: Experiment }) {
  const t = useTranslations('experiments.detail');
  const tn = useTranslations('experiments.create');
  const tc = useTranslations('common');
  const format = useFormat();
  const region = useRegionName();
  const channel = useChannelName()(test.channel);
  const { workspace, canEdit } = useWorkspace();
  const { start } = useExperimentActions(test);
  const today = useToday();
  const progress = progressOf(test, today);

  if (test.status === 'draft') {
    const weeks = plannedWeeks(test);
    const first = addDays(today, 1);
    const last = addDays(first, weeks * 7);
    return (
      <Panel title={t('draftTitle')} body={t('draftBody')}>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
          <Fact label={tn('weeks')} value={tn('weeksValue', { count: weeks })} />
          <Fact label={tn('from')} value={format.weekday(first)} />
          <Fact label={tn('until')} value={format.weekday(last)} />
        </dl>
        {canEdit ? (
          <ConfirmButton
            action="start-experiment"
            variant="money"
            confirmVariant="money"
            title={t('start.title')}
            body={
              <>
                <p>
                  {t('start.body', {
                    channel,
                    regions: format.list(test.regions.map(region)),
                    first: format.weekday(first),
                    last: format.weekday(last),
                  })}
                </p>
                <p>{workspace.isSimulated ? t('start.demo') : t('start.real')}</p>
              </>
            }
            confirm={t('start.action')}
            onConfirm={start}
            className="justify-self-start"
          >
            <PlayIcon aria-hidden />
            {t('start.action')}
          </ConfirmButton>
        ) : (
          <Locked>{tc('viewerOnly')}</Locked>
        )}
      </Panel>
    );
  }
  if (test.status === 'running' && progress && test.startDay) {
    const { done, total } = progress;
    if (test.startDay > today) {
      return (
        <Panel
          title={t('scheduledTitle', { date: format.weekday(test.startDay) })}
          body={t('scheduledBody')}
        >
          <DayBar done={0} total={total} />
        </Panel>
      );
    }
    return done < LEAST_DAYS ? (
      <Panel title={t('earlyTitle')} body={t('earlyBody', { day: done, total })}>
        <DayBar done={done} total={total} />
      </Panel>
    ) : (
      <Panel title={t('soFar', { days: done, total })} body={t('readable')}>
        <DayBar done={done} total={total} />
      </Panel>
    );
  }
  return <Panel title={t('noneTitle')} body={t('noneBody')} />;
}

function Panel({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <Card className="grid gap-5 px-4 py-5 sm:px-6 sm:py-6">
      <div>
        <h2 className="text-xl leading-7 font-semibold text-balance">{title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
      </div>
      {children}
    </Card>
  );
}

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="mt-0.5 font-semibold">{value}</dd>
  </div>
);
