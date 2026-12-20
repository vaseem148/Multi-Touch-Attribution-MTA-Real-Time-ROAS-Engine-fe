'use client';

import {
  CalendarClockIcon,
  ChevronsRightIcon,
  FastForwardIcon,
  Loader2Icon,
  PauseIcon,
  PlayIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip } from '@/components/ui/tooltip';
import { useClock } from '@/lib/clock';
import { useDemoClock } from '@/lib/demo-clock';
import { dayAt } from '@/lib/format';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';

/** The time in the shop. `data-clock` carries the day for the scripts that drive the app. */
function ClockTime() {
  const format = useFormat();
  const clock = useClock();
  if (!clock) return null;
  const iso = new Date(clock).toISOString();
  return (
    <time dateTime={iso} data-clock={dayAt(clock)} className="truncate">
      {/* Boxes of their own: in Arabic the year and the hour would otherwise read as one number. */}
      <span className="inline-block sm:hidden">{format.date(iso)}</span>
      <span className="inline-block max-sm:hidden">{format.dateYear(iso)}</span>
      <span className="ms-2 inline-block">{format.time(iso)}</span>
    </time>
  );
}

/** Header version: the time, pause or run, and a menu to skip ahead. */
export function HeaderClock() {
  const t = useTranslations('clock');
  const { canEdit, workspace } = useWorkspace();
  const { market, moving, skip, setRunning, busy } = useDemoClock();
  return (
    <div
      role="group"
      aria-label={t('label')}
      data-moving={moving}
      className="flex h-9 min-w-0 items-center rounded-md border bg-card/70 ps-2.5 pe-0.5 text-xs"
    >
      <Tooltip
        content={workspace.isSimulated ? t('hint', { speed: market?.speed ?? 60 }) : t('liveHint')}
      >
        <span className="flex min-w-0 items-center gap-2 pe-2 font-mono whitespace-nowrap tabular">
          {moving ? (
            <Loader2Icon className="size-3.5 shrink-0 animate-spin text-truth-text" aria-hidden />
          ) : (
            <CalendarClockIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          )}
          <ClockTime />
          {moving ? <span className="sr-only">{t('moving')}</span> : null}
        </span>
      </Tooltip>
      {market && canEdit ? (
        <>
          <Button
            variant="ghost"
            size="icon-sm"
            className="size-7.5"
            data-action="run-clock"
            aria-label={market.running ? t('pause') : t('run')}
            title={market.running ? t('pause') : t('run')}
            disabled={busy || moving}
            onClick={() => setRunning(!market.running)}
          >
            {market.running ? <PauseIcon aria-hidden /> : <PlayIcon aria-hidden />}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="size-7.5"
                data-menu="skip"
                aria-label={t('skip')}
                title={t('skip')}
                disabled={moving}
              >
                <FastForwardIcon className="rtl:-scale-x-100" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                {t('day', { day: market.day, last: market.lastDay })}
              </DropdownMenuLabel>
              <DropdownMenuItem data-skip="1" onSelect={() => skip(1)}>
                <ChevronsRightIcon className="rtl:-scale-x-100" aria-hidden />
                {t('skipDay')}
              </DropdownMenuItem>
              <DropdownMenuItem data-skip="7" onSelect={() => skip(7)}>
                <FastForwardIcon className="rtl:-scale-x-100" aria-hidden />
                {t('skipWeek')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      ) : null}
    </div>
  );
}
