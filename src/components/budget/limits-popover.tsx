'use client';

import { SlidersHorizontalIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type Bounds, DEFAULT_HIGH, DEFAULT_LOW } from '@/lib/plans';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

const HIGHEST = 5;
export const USUAL: Bounds = { low: DEFAULT_LOW, high: DEFAULT_HIGH };

export const isUsual = (bounds: Bounds) =>
  bounds.low === DEFAULT_LOW && bounds.high === DEFAULT_HIGH;

/** How far a plan may move one channel, in percent of today's budget. */
export function LimitsPopover({
  channel,
  name,
  today,
  bounds,
  onChange,
}: {
  channel: string;
  name: string;
  today: number;
  bounds: Bounds;
  onChange: (bounds: Bounds) => void;
}) {
  const t = useTranslations('budget.limits');
  const format = useFormat();
  const id = useId();
  const changed = !isUsual(bounds);
  const field = (side: 'low' | 'high') => (
    <div className="grid gap-1.5">
      <Label htmlFor={`${id}-${side}`}>{t(side)}</Label>
      <div className="relative" dir="ltr">
        <Input
          id={`${id}-${side}`}
          type="number"
          inputMode="numeric"
          min={0}
          max={HIGHEST * 100}
          step={5}
          data-limit={`${channel}-${side}`}
          value={Math.round(bounds[side] * 100)}
          onChange={(event) => {
            const share = Math.min(HIGHEST, Math.max(0, Number(event.target.value) / 100 || 0));
            onChange({ ...bounds, [side]: share });
          }}
          className="pe-7 tabular"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-2.5 grid place-items-center text-sm text-muted-foreground"
        >
          %
        </span>
      </div>
      <p className="text-xs text-muted-foreground tabular">
        {t('amount', { amount: format.money(today * bounds[side]) })}
      </p>
    </div>
  );
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t('open', { channel: name })}
          title={changed ? t('changed') : t('open', { channel: name })}
          data-action={`limits-${channel}`}
          className={cn(changed && 'text-money-text')}
        >
          <SlidersHorizontalIcon aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-4">
        <p className="text-sm font-semibold">{name}</p>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{t('title')}</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {field('low')}
          {field('high')}
        </div>
        <p className="mt-3 text-xs leading-5 text-pretty text-muted-foreground">{t('note')}</p>
        <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
          <Button
            variant="secondary"
            size="sm"
            data-action="keep-budget"
            onClick={() => onChange({ low: 1, high: 1 })}
          >
            {t('keep')}
          </Button>
          {changed ? (
            <Button variant="ghost" size="sm" onClick={() => onChange(USUAL)}>
              {t('usual')}
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
