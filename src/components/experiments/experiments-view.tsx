'use client';

import { ChevronRightIcon, FlaskConicalIcon, PlusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ChannelLabel, ChannelSign, useChannelName } from '@/components/channel';
import { IntervalPlot } from '@/components/charts/interval-plot';
import { Mark } from '@/components/charts/marks';
import { RegionTiles } from '@/components/figures/region-tiles';
import { EmptyState, Locked, PageHeader, QueryView } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from '@/i18n/navigation';
import type { Experiment } from '@/lib/api/types';
import { byCatalog } from '@/lib/channels';
import { progressOf } from '@/lib/experiments';
import { useExperiments } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';
import { HowCard } from './how-card';
import { DayBar, StatusBadge, useToday } from './parts';

export function ExperimentsView() {
  const t = useTranslations('experiments');
  const tc = useTranslations('common');
  const { canEdit } = useWorkspace();
  const query = useExperiments();
  const plan = (
    <Button asChild variant="money" data-action="plan-experiment">
      <Link href="/experiments/new">
        <PlusIcon aria-hidden />
        {t('plan')}
      </Link>
    </Button>
  );
  return (
    <>
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        actions={canEdit ? plan : <Locked className="max-w-xs">{tc('viewerOnly')}</Locked>}
      />
      <QueryView
        query={query}
        loading={
          <div className="grid gap-4" aria-busy="true">
            <Skeleton className="h-72 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
        }
      >
        {(tests) =>
          tests.length ? (
            <div className="grid grid-cols-1 gap-4">
              <Running tests={tests.filter((test) => test.status === 'running')} />
              <Found tests={tests} />
              <AllTests tests={tests} />
              <HowCard />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              <EmptyState
                icon={FlaskConicalIcon}
                title={t('emptyTitle')}
                body={t('emptyBody')}
                action={
                  <>
                    {canEdit ? plan : null}
                    <Button asChild variant="outline">
                      <Link href="/health#server">{t('emptyAction')}</Link>
                    </Button>
                  </>
                }
              />
              <HowCard />
            </div>
          )
        }
      </QueryView>
    </>
  );
}

function Running({ tests }: { tests: readonly Experiment[] }) {
  const t = useTranslations('experiments');
  const format = useFormat();
  const today = useToday();
  return tests.map((test) => {
    const progress = progressOf(test, today);
    if (!progress || !test.startDay || !test.endDay) return null;
    const waiting = test.startDay > today;
    return (
      <Card
        key={test.id}
        className="grid grid-cols-1 items-center gap-x-8 gap-y-5 border-truth/35 p-4 sm:p-5 lg:grid-cols-[15rem_1fr_auto]"
      >
        <RegionTiles paused={test.regions} size="sm" className="max-w-60 max-lg:order-2" />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="eyebrow">{t('now.title')}</span>
            <ChannelLabel channel={test.channel} size="sm" className="text-[13px]" />
          </p>
          <h2 className="mt-1.5 text-lg leading-7 font-semibold text-balance">
            <bdi>{test.name}</bdi>
          </h2>
          <DayBar {...progress} className="mt-4 max-w-xl" />
          <p className="mt-2 flex max-w-xl flex-wrap justify-between gap-x-4 text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">
              {waiting
                ? t('now.starts', { date: format.weekday(test.startDay) })
                : t('now.day', { day: progress.done + 1, total: progress.total })}
            </span>
            <span>{t('now.ends', { date: format.weekday(test.endDay) })}</span>
          </p>
        </div>
        <Button asChild variant="outline" className="justify-self-start max-lg:order-3">
          <Link href={`/experiments/${test.id}`}>{t('now.open')}</Link>
        </Button>
      </Card>
    );
  });
}

/** The newest finished test of every channel. */
function Found({ tests }: { tests: readonly Experiment[] }) {
  const t = useTranslations('experiments.found');
  const name = useChannelName();
  const latest = new Map<string, Experiment>();
  for (const test of tests) {
    const { result } = test;
    if (test.status === 'running' || typeof result?.iroas !== 'number') continue;
    if (!latest.has(test.channel)) latest.set(test.channel, test);
  }
  const rows = [...latest.values()].sort((a, b) => byCatalog(a.channel, b.channel));
  if (!rows.length) return null;
  return (
    <Card>
      <CardHeader title={t('title')} note={t('note')} />
      <CardContent>
        <IntervalPlot
          rows={rows.map((test) => ({
            key: test.channel,
            name: name(test.channel),
            label: (
              <Link
                href={`/experiments/${test.id}`}
                className="flex rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/70"
              >
                <ChannelLabel channel={test.channel} />
              </Link>
            ),
            measured: test.result?.iroas ?? null,
            low: test.result?.iroasLow ?? null,
            high: test.result?.iroasHigh ?? null,
            click: test.result?.attributedRoas,
            claim: test.result?.platformRoas,
            truth: test.result?.trueRoas,
          }))}
        />
      </CardContent>
    </Card>
  );
}

function AllTests({ tests }: { tests: readonly Experiment[] }) {
  const t = useTranslations('experiments');
  const tc = useTranslations('common');
  const te = useTranslations('evidence');
  const format = useFormat();
  return (
    <Card>
      <CardHeader title={t('list.title')} />
      <ul className="divide-y border-t">
        {tests.map((test) => {
          const { result } = test;
          return (
            <li key={test.id}>
              <Link
                href={`/experiments/${test.id}`}
                data-experiment={test.id}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3.5 gap-y-1 px-4 py-3 text-sm transition-colors outline-none hover:bg-secondary/50 focus-visible:bg-secondary/60 sm:px-5 md:grid-cols-[auto_minmax(0,1fr)_11rem_12rem_1rem]"
              >
                <ChannelSign channel={test.channel} size="lg" />
                <span className="min-w-0">
                  <span className="block w-fit max-w-full truncate font-medium" dir="auto">
                    {test.name}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <StatusBadge status={test.status} />
                    {t('list.regionCount', { count: test.regions.length })}
                    {test.calibrated ? <Badge tone="money">{t('list.used')}</Badge> : null}
                  </span>
                </span>
                <span className="text-[13px] text-muted-foreground max-md:hidden">
                  {test.startDay && test.endDay
                    ? tc('period', format.period({ first: test.startDay, last: test.endDay }))
                    : t('list.noDates')}
                </span>
                <span className="text-end">
                  {typeof result?.iroas === 'number' ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 font-semibold tabular">
                        <Mark kind="measured" className="size-3.5" />
                        {format.ratio(result.iroas)}
                      </span>
                      <span className="block text-xs text-muted-foreground tabular max-md:hidden">
                        {te('range', {
                          low: format.ratio(result.iroasLow),
                          high: format.ratio(result.iroasHigh),
                        })}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-muted-foreground">{t('list.noResult')}</span>
                  )}
                </span>
                <ChevronRightIcon
                  className="size-4 text-muted-foreground max-md:hidden rtl:-scale-x-100"
                  aria-hidden
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
