'use client';

import { ChevronsRightIcon, FastForwardIcon, Loader2Icon, PauseIcon, PlayIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { useClock } from '@/lib/clock';
import { useDemoClock } from '@/lib/demo-clock';
import { TIME_ZONE } from '@/lib/format';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';

/** How much of the shop's day has passed, from 0 to 1. */
function dayShare(clock: number): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(clock)
    .split(':');
  return (Number(parts[0]) * 60 + Number(parts[1])) / 1440;
}

/** The big clock of the live page: the time, how far the day is, and the controls of the demo. */
export function ClockPanel({ className }: { className?: string }) {
  const t = useTranslations('clock');
  const tl = useTranslations('live');
  const format = useFormat();
  const clock = useClock();
  const { canEdit } = useWorkspace();
  const { market, moving, skip, setRunning, busy } = useDemoClock();
  const iso = new Date(clock || 0).toISOString();
  return (
    <div className={cn('flex flex-col', className)}>
      <p className="flex items-center gap-2 text-[13px] leading-5 text-muted-foreground">
        {tl('today')}
        {market && !market.running ? (
          <span className="rounded-sm bg-secondary px-1.5 text-[11px] font-medium text-secondary-foreground">
            {t('paused')}
          </span>
        ) : null}
      </p>
      <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5">
        <span className="font-mono text-[26px] leading-9 font-semibold tabular">
          {format.time(iso)}
        </span>
        <span className="text-[13px] text-muted-foreground">{format.dateYear(iso)}</span>
      </p>
      <div className="mt-1 h-1 overflow-hidden rounded-full bg-secondary" aria-hidden>
        <div
          className="h-full rounded-full bg-truth transition-[width] duration-1000 ease-linear"
          style={{ width: `${dayShare(clock) * 100}%` }}
        />
      </div>
      {market && canEdit ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            disabled={busy || moving}
            onClick={() => setRunning(!market.running)}
          >
            {market.running ? <PauseIcon aria-hidden /> : <PlayIcon aria-hidden />}
            {market.running ? t('pauseShort') : t('runShort')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={moving}
            data-action="skip-day"
            aria-label={t('skipDay')}
            title={t('skipDay')}
            onClick={() => skip(1)}
          >
            {moving ? (
              <Loader2Icon className="animate-spin" aria-hidden />
            ) : (
              <ChevronsRightIcon className="rtl:-scale-x-100" aria-hidden />
            )}
            {t('dayShort')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={moving}
            aria-label={t('skipWeek')}
            title={t('skipWeek')}
            onClick={() => skip(7)}
          >
            <FastForwardIcon className="rtl:-scale-x-100" aria-hidden />
            {t('weekShort')}
          </Button>
        </div>
      ) : (
        <p className="mt-2 text-xs leading-4 text-muted-foreground">
          {market ? t('hint', { speed: market.speed }) : t('liveHint')}
        </p>
      )}
      {moving ? (
        <p role="status" className="mt-2 text-xs text-truth-text">
          {t('moving')}
        </p>
      ) : null}
    </div>
  );
}
