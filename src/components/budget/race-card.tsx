'use client';

import { FastForwardIcon, LoaderCircleIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ChartFrame, Legend } from '@/components/charts/chart-frame';
import { TimeChart, type TimeSeries } from '@/components/charts/time-chart';
import { Locked, Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import type { Plan, Simulation } from '@/lib/api/types';
import { gainPerDay, movedSpend, promiseOf, raceOf } from '@/lib/plans';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';

const DAYS = 28;
const WEEKS = 4;

/**
 * Promise and reality: the plan lived through for 28 days of the simulated market, as money ahead of
 * today's budgets. Before that, only the promise is drawn.
 */
export function RaceCard({
  plan,
  simulation,
  running,
  error,
  onRun,
}: {
  plan: Plan;
  simulation: Simulation | undefined;
  running: boolean;
  error: unknown;
  onRun: () => void;
}) {
  const t = useTranslations('budget.race');
  const format = useFormat();
  const promised = promiseOf(plan.claimedGain, DAYS, WEEKS);
  const lived = simulation ? raceOf(simulation) : null;
  const weekName = (week: number) => (week ? t('week', { week: format.number(week) }) : t('start'));
  const money = (value: number | null | undefined) =>
    format.money(value, { signed: true, digits: 0 });
  const series: TimeSeries[] = [
    {
      key: 'promised',
      label: t('promised'),
      color: 'var(--money)',
      values: promised,
      dashed: true,
    },
    ...(lived ? [{ key: 'lived', label: t('earned'), color: 'var(--truth)', values: lived }] : []),
  ];
  return (
    <ChartFrame
      title={t('title')}
      note={t('note')}
      table={() => ({
        head: ['', t('promised'), t('earned')],
        rows: promised.map((value, week) => ({
          key: String(week),
          cells: [weekName(week), money(value), money(lived?.[week])],
        })),
      })}
    >
      <div
        className="mb-4 flex min-h-[4.25rem] flex-col justify-center"
        data-lived={simulation ? Math.round(gainPerDay(simulation)) : undefined}
      >
        {simulation ? (
          <>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[34px] leading-11 font-semibold ltr:tracking-tight">
                {money(simulation.gain)}
              </span>
              <span className="text-sm text-muted-foreground">{t('after')}</span>
            </p>
            <p className="text-[13px] leading-5 text-muted-foreground">
              {t('perDay', {
                earned: money(gainPerDay(simulation)),
                promised: money(plan.claimedGain),
              })}
            </p>
          </>
        ) : (
          <Run running={running} error={error} onRun={onRun} disabled={movedSpend(plan.rows) < 1} />
        )}
      </div>
      <Legend
        items={[
          { key: 'promised', label: t('promised'), color: 'var(--money)', shape: 'dash' },
          { key: 'lived', label: t('earned'), color: 'var(--truth)', shape: 'line' },
        ]}
      />
      <TimeChart
        key={simulation?.gain ?? 'promise'}
        className={simulation ? 'animate-reveal' : undefined}
        label={t('axis')}
        height={224}
        points={promised.map((_, week) => ({
          key: String(week),
          title: weekName(week),
          label: weekName(week),
        }))}
        series={series}
        rule={{ value: 0, label: t('today'), side: 'right' }}
        format={money}
        axis={format.compact}
      />
      <p className="mt-1 text-xs text-muted-foreground">{t('axis')}</p>
    </ChartFrame>
  );
}

function Run({
  running,
  error,
  onRun,
  disabled,
}: {
  running: boolean;
  error: unknown;
  onRun: () => void;
  disabled: boolean;
}) {
  const t = useTranslations('budget.race');
  const tc = useTranslations('common');
  const { workspace, canEdit } = useWorkspace();
  if (!workspace.isSimulated)
    return (
      <p className="max-w-lg text-sm leading-6 text-pretty text-muted-foreground">
        {t('onlyDemo')}
      </p>
    );
  if (!canEdit) return <Locked>{tc('viewerOnly')}</Locked>;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button
        variant="money"
        onClick={onRun}
        disabled={running || disabled}
        data-action="live-through"
      >
        {running ? (
          <LoaderCircleIcon className="animate-spin" aria-hidden />
        ) : (
          <FastForwardIcon className="rtl:-scale-x-100" aria-hidden />
        )}
        {running ? t('running') : t('run')}
      </Button>
      {error ? (
        <Problem error={error} />
      ) : (
        <p className="min-w-0 flex-1 basis-48 text-[13px] leading-5 text-pretty text-muted-foreground">
          {t('ask')}
        </p>
      )}
    </div>
  );
}
