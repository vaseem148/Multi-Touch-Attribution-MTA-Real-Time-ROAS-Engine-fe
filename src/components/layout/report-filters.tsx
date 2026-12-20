'use client';

import { CalendarDaysIcon, ChevronDownIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Mark } from '@/components/charts/marks';
import { MODEL_GROUPS } from '@/components/figures/model-picker';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { useCalmClock } from '@/lib/clock';
import { daysBetween, MAX_DAYS, type PeriodFilter, PRESETS } from '@/lib/filters';
import { dayAt } from '@/lib/format';
import { useFilters } from '@/lib/use-filters';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

const DAY = 86_400_000;

/** The calendar days that a filter stands for. Reports end yesterday. */
export function resolvePeriod(
  period: PeriodFilter,
  clock: number,
): { first: string; last: string } {
  if ('from' in period) return { first: period.from, last: period.to };
  const last = dayAt(clock - DAY);
  return { first: dayAt(Date.parse(last) - (period.days - 1) * DAY), last };
}

export function PeriodPicker() {
  const t = useTranslations('filters');
  const tc = useTranslations('common');
  const format = useFormat();
  const clock = useCalmClock();
  const { period, set } = useFilters();
  const [open, setOpen] = useState(false);
  const shown = resolvePeriod(period, clock);
  const days = 'days' in period ? period.days : null;
  const dates = tc('period', format.period(shown));
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="gap-2 px-2.5 text-[13px]"
          data-filter="period"
          aria-label={`${t('period')}: ${days ? `${t('days', { count: days })}, ` : ''}${dates}`}
        >
          <CalendarDaysIcon className="text-muted-foreground max-[25rem]:hidden" aria-hidden />
          <span className={cn(days && 'max-xl:hidden')}>{dates}</span>
          {days ? (
            <span className="font-normal text-muted-foreground max-xl:font-medium max-xl:text-foreground">
              {t('daysShort', { count: days })}
            </span>
          ) : null}
          <ChevronDownIcon className="size-3.5 text-muted-foreground" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={t('period')}>
          {PRESETS.map((preset) => (
            <Button
              key={preset}
              variant={days === preset ? 'default' : 'outline'}
              size="sm"
              data-days={preset}
              aria-pressed={days === preset}
              onClick={() => {
                set({ period: { days: preset } });
                setOpen(false);
              }}
            >
              {t('daysShort', { count: preset })}
            </Button>
          ))}
        </div>
        <DatesForm
          key={`${shown.first}${shown.last}`}
          first={shown.first}
          last={shown.last}
          max={dayAt(clock)}
          onApply={(from, to) => {
            set({ period: { from, to } });
            setOpen(false);
          }}
        />
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t('yesterday')}</p>
      </PopoverContent>
    </Popover>
  );
}

function DatesForm({
  first,
  last,
  max,
  onApply,
}: {
  first: string;
  last: string;
  max: string;
  onApply: (from: string, to: string) => void;
}) {
  const t = useTranslations('filters');
  const [from, setFrom] = useState(first);
  const [to, setTo] = useState(last);
  const length = from && to ? daysBetween(from, to) : 0;
  const error =
    length < 1 ? t('badDates') : length > MAX_DAYS ? t('tooLong', { days: MAX_DAYS }) : '';
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!error) onApply(from, to);
  };
  return (
    <form className="mt-3 grid grid-cols-2 gap-2.5 border-t pt-3" onSubmit={submit}>
      <Field label={t('from')} htmlFor="period-from">
        <Input
          id="period-from"
          type="date"
          value={from}
          max={max}
          onChange={(event) => setFrom(event.target.value)}
        />
      </Field>
      <Field label={t('to')} htmlFor="period-to">
        <Input
          id="period-to"
          type="date"
          value={to}
          max={max}
          onChange={(event) => setTo(event.target.value)}
        />
      </Field>
      {error ? (
        <p role="alert" className="col-span-2 text-xs text-critical">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="sm" className="col-span-2" disabled={Boolean(error)}>
        {t('apply')}
      </Button>
    </form>
  );
}

export function ModelFilter() {
  const t = useTranslations('models');
  const { model, set } = useFilters();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="gap-2 px-2.5 text-[13px]"
          data-filter="model"
          aria-label={`${t('pick')}: ${t(`name.${model}`)}`}
        >
          {model === 'calibrated' ? <Mark kind="measured" /> : <Mark kind="click" />}
          <span>{t(`name.${model}`)}</span>
          <ChevronDownIcon className="size-3.5 text-muted-foreground" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        {MODEL_GROUPS.map((group) => (
          <div key={group.key} role="group" aria-label={t(`group.${group.key}`)}>
            <DropdownMenuLabel className="pt-2 pb-1 eyebrow">
              {t(`group.${group.key}`)}
            </DropdownMenuLabel>
            {group.models.map((option) => (
              <DropdownMenuCheckboxItem
                key={option}
                role="menuitemradio"
                data-value={option}
                checked={option === model}
                onSelect={() => set({ model: option })}
              >
                <span className="min-w-0">
                  <span className="block leading-5 font-medium">{t(`name.${option}`)}</span>
                  <span className="block text-xs leading-4 text-muted-foreground">
                    {t(`short.${option}`)}
                  </span>
                </span>
              </DropdownMenuCheckboxItem>
            ))}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
