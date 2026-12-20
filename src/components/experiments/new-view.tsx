'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeftIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { toast } from 'sonner';
import { ChannelLabel, useChannelName, useRegionName } from '@/components/channel';
import { ErrorState, Locked, PageHeader, Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Segmented } from '@/components/ui/tabs';
import { Link, useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api/client';
import type { Design, Experiment } from '@/lib/api/types';
import { isChannel } from '@/lib/channels';
import { problemCode, useProblem } from '@/lib/errors';
import { addDays, blockedBy } from '@/lib/experiments';
import { useExperiments, wsKey } from '@/lib/queries';
import { useUrlState } from '@/lib/url-state';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';
import { ChannelChoice, useFacts } from './channel-choice';
import { useToday } from './parts';
import { NoPlan, RegionChoice, RegionsLoading } from './region-choice';

const WEEKS = ['2', '3', '4', '5', '6'] as const;

/** The API compares groups of regions on past orders; asking again with the same answer is free. */
function useDesigns(channel: string | null, weeks: number) {
  const { workspaceId, canEdit } = useWorkspace();
  return useQuery({
    queryKey: wsKey(workspaceId, 'plan', { channel, weeks }),
    queryFn: ({ signal }) =>
      api<Design[]>(`/workspaces/${workspaceId}/experiments/plan`, {
        method: 'POST',
        body: { channel, weeks },
        signal,
      }),
    enabled: channel !== null && canEdit,
    retry: false,
    staleTime: 10 * 60_000,
  });
}

export function NewExperimentView() {
  const t = useTranslations('experiments.create');
  const td = useTranslations('experiments.detail');
  const tc = useTranslations('common');
  const { canEdit } = useWorkspace();
  return (
    <>
      <Link
        href="/experiments"
        className="mb-3 inline-flex items-center gap-1.5 rounded-sm text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/70"
      >
        <ArrowLeftIcon className="size-3.5 rtl:-scale-x-100" aria-hidden />
        {td('back')}
      </Link>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      {canEdit ? <Planner /> : <Locked>{tc('viewerOnly')}</Locked>}
    </>
  );
}

function Planner() {
  const t = useTranslations('experiments.create');
  const name = useChannelName();
  const format = useFormat();
  const facts = useFacts();
  const { params, patch } = useUrlState();
  const asked = params.get('channel');
  const channel = asked && isChannel(asked) ? asked : null;
  const [weeks, setWeeks] = useState<(typeof WEEKS)[number]>('4');
  const [group, setGroup] = useState(0);
  const [title, setTitle] = useState<string | null>(null);
  const [hypothesis, setHypothesis] = useState('');
  const tests = useExperiments().data ?? [];
  const designs = useDesigns(channel, Number(weeks));
  const design = designs.data?.[group] ?? designs.data?.[0];
  const heading = title ?? (channel ? t('defaultName', { channel: name(channel) }) : '');
  const tested = new Set(tests.filter((test) => test.calibrated).map((test) => test.channel));

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1fr_21rem]">
      <Card className="divide-y">
        <Step number={1} title={t('channel')} note={t('channelNote')}>
          <ChannelChoice
            value={channel}
            tested={tested}
            onChange={(next) => {
              patch({ channel: next });
              setGroup(0);
            }}
          />
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-sm font-medium">{t('weeks')}</span>
            <Segmented
              label={t('weeks')}
              value={weeks}
              onChange={(next) => {
                setWeeks(next);
                setGroup(0);
              }}
              options={WEEKS.map((value) => ({
                value,
                label: t('weeksValue', { count: Number(value) }),
              }))}
            />
            <span className="text-[13px] text-muted-foreground">{t('weeksNote')}</span>
          </div>
        </Step>
        <Step number={2} title={t('regions')} note={t('regionsNote')} waiting={!channel}>
          {!channel ? null : designs.isPending ? (
            <RegionsLoading />
          ) : designs.isError ? (
            problemCode(designs.error) === 'NOT_ENOUGH_HISTORY' ? (
              <NoPlan />
            ) : (
              <ErrorState error={designs.error} onRetry={() => void designs.refetch()} />
            )
          ) : designs.data.length ? (
            <RegionChoice
              designs={designs.data}
              claim={facts[channel]?.claim ?? null}
              value={Math.min(group, designs.data.length - 1)}
              onChange={setGroup}
            />
          ) : (
            <NoPlan />
          )}
        </Step>
        <Step number={3} title={t('words')} waiting={!design}>
          {design ? (
            <div className="grid gap-4">
              <Field label={t('name')} htmlFor="experiment-name">
                <Input
                  id="experiment-name"
                  dir="auto"
                  maxLength={120}
                  value={heading}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </Field>
              <Field
                label={t('hypothesis')}
                htmlFor="experiment-hypothesis"
                hint={t('hypothesisHint')}
              >
                <Textarea
                  id="experiment-hypothesis"
                  dir="auto"
                  maxLength={1000}
                  value={hypothesis}
                  onChange={(event) => setHypothesis(event.target.value)}
                />
              </Field>
            </div>
          ) : null}
        </Step>
      </Card>
      <Summary
        channel={channel}
        weeks={Number(weeks)}
        design={design ?? null}
        name={heading.trim()}
        hypothesis={hypothesis.trim()}
        tests={tests}
        saved={design ? format.money(design.spendSaved) : null}
      />
    </div>
  );
}

function Step({
  number,
  title,
  note,
  waiting = false,
  children,
}: {
  number: number;
  title: string;
  note?: string;
  waiting?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="px-4 py-5 sm:px-6" data-step={number}>
      <div className="flex items-start gap-3">
        <span
          className="mt-px grid size-6 shrink-0 place-items-center rounded-full border border-truth/50 font-mono text-xs text-truth-text"
          aria-hidden
        >
          {number}
        </span>
        <div className={waiting ? 'opacity-60' : undefined}>
          <h2 className="text-[15px] leading-6 font-semibold">{title}</h2>
          {note ? (
            <p className="mt-0.5 text-[13px] leading-5 text-pretty text-muted-foreground">{note}</p>
          ) : null}
        </div>
      </div>
      {waiting ? null : <div className="mt-4 sm:ps-9">{children}</div>}
    </section>
  );
}

function Summary({
  channel,
  weeks,
  design,
  name,
  hypothesis,
  tests,
  saved,
}: {
  channel: string | null;
  weeks: number;
  design: Design | null;
  name: string;
  hypothesis: string;
  tests: readonly Experiment[];
  saved: string | null;
}) {
  const t = useTranslations('experiments.create');
  const tl = useTranslations('experiments.list');
  const tc = useTranslations('charts');
  const td = useTranslations('experiments.detail.start');
  const { workspaceId, workspace } = useWorkspace();
  const format = useFormat();
  const region = useRegionName();
  const router = useRouter();
  const problem = useProblem();
  const today = useToday();
  const blocked = blockedBy(tests, today);
  const first = addDays(today, 1);
  const ready = design !== null && channel !== null && name.length >= 2;

  const save = useMutation({
    mutationFn: async (start: boolean) => {
      const test = await api<Experiment>(`/workspaces/${workspaceId}/experiments`, {
        method: 'POST',
        body: { name, hypothesis, channel, regions: design?.regions, weeks },
      });
      if (start) {
        // The draft is safe by now, so a refused start is told on its page instead of here.
        await api(`/experiments/${test.id}/start`, { method: 'POST' }).then(
          () => toast.success(td('done')),
          (error: unknown) => toast.error(problem(error)),
        );
      }
      return test;
    },
    onSuccess: (test) => router.push(`/experiments/${test.id}`),
  });

  return (
    <Card className="px-4 py-5 sm:px-5 xl:sticky xl:top-20">
      <h2 className="text-[15px] leading-6 font-semibold">{t('summary')}</h2>
      <dl className="mt-3 divide-y text-sm">
        <Line label={tc('channel')}>
          {channel ? <ChannelLabel channel={channel} size="sm" /> : '–'}
        </Line>
        <Line label={tl('regions')}>{design ? format.list(design.regions.map(region)) : '–'}</Line>
        <Line label={t('from')}>{format.weekday(first)}</Line>
        <Line label={t('until')}>{format.weekday(addDays(first, weeks * 7))}</Line>
        <Line label={t('risk')}>{design ? format.money(design.revenueAtRisk) : '–'}</Line>
        <Line label={t('saved')}>{saved ?? '–'}</Line>
      </dl>
      <p className="mt-3 text-[13px] leading-5 text-pretty text-muted-foreground">
        {blocked
          ? t('blocked', {
              name: blocked.test.name,
              date: format.dateYear(addDays(blocked.from, -1)),
            })
          : `${t('ifToday')} ${workspace.isSimulated ? td('demo') : td('real')}`}
      </p>
      <Problem error={save.error} className="mt-3" />
      <div className="mt-4 grid gap-2">
        <Button
          variant={blocked ? 'outline' : 'money'}
          data-action="create-start"
          disabled={!ready || save.isPending || blocked !== null}
          onClick={() => save.mutate(true)}
        >
          {t('start')}
        </Button>
        <Button
          variant={blocked ? 'money' : 'outline'}
          data-action="create-draft"
          disabled={!ready || save.isPending}
          onClick={() => save.mutate(false)}
        >
          {t('draft')}
        </Button>
      </div>
    </Card>
  );
}

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[7.5rem_1fr] gap-x-3 py-2">
    <dt className="text-[13px] text-muted-foreground">{label}</dt>
    <dd className="min-w-0 font-medium">{children}</dd>
  </div>
);
