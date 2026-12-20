'use client';

import { useTranslations } from 'next-intl';
import { useRegionName } from '@/components/channel';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

/**
 * Where a region sits on the schematic map of the Gulf: column, row and the code of its airport.
 * North is up and west is left in both languages, as on every map.
 */
const PLACES: Record<string, [column: number, row: number, code: string]> = {
  kuwait_city: [3, 1, 'KWI'],
  dammam: [3, 2, 'DMM'],
  manama: [4, 2, 'BAH'],
  doha: [4, 3, 'DOH'],
  riyadh: [2, 3, 'RUH'],
  madinah: [1, 3, 'MED'],
  jeddah: [1, 4, 'JED'],
  abu_dhabi: [5, 4, 'AUH'],
  dubai: [6, 3, 'DXB'],
  sharjah: [7, 3, 'SHJ'],
  ajman: [7, 2, 'AJM'],
  ras_al_khaimah: [7, 1, 'RAK'],
  al_ain: [6, 4, 'AAN'],
  muscat: [7, 5, 'MCT'],
};
const COLUMNS = 7;
const ROWS = 5;

/**
 * Regions as tiles: where the channel is switched off, and which regions stand for "no test". The
 * share of a control region in that mix is printed on its tile.
 */
export function RegionTiles({
  paused,
  weights,
  size = 'md',
  className,
}: {
  paused: readonly string[];
  weights?: Readonly<Record<string, number>>;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const t = useTranslations('regionsMap');
  const name = useRegionName();
  const format = useFormat();
  const off = new Set(paused);
  return (
    <ul
      dir="ltr"
      aria-label={t('label')}
      className={cn('grid', size === 'sm' ? 'gap-1' : 'gap-1.5', className)}
      style={{ gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: COLUMNS * ROWS }, (_, index) => {
        const column = (index % COLUMNS) + 1;
        const row = Math.floor(index / COLUMNS) + 1;
        const place = Object.entries(PLACES).find(([, [c, r]]) => c === column && r === row);
        if (!place) return <li key={index} aria-hidden className="rounded-md bg-secondary/25" />;
        const [key, [, , code]] = place;
        const weight = weights?.[key];
        const state = off.has(key) ? t('paused') : t('control');
        return (
          <li
            key={key}
            title={`${name(key)}: ${state}`}
            data-region={off.has(key) ? 'paused' : 'control'}
            className={cn(
              'flex aspect-[4/3] min-w-0 flex-col items-center justify-center rounded-md border text-center',
              size === 'md' && 'sm:aspect-[8/5]',
              off.has(key)
                ? 'border-truth bg-truth text-truth-ink'
                : 'border-input bg-card text-foreground',
            )}
          >
            <span
              className={cn(
                'font-mono font-semibold',
                size === 'sm' ? 'text-[10px] leading-3' : 'text-xs leading-4 sm:text-[13px]',
              )}
              aria-hidden
            >
              {code}
            </span>
            <span className="sr-only">
              {name(key)}: {state}
            </span>
            {size === 'md' ? (
              <span
                className={cn(
                  'w-full truncate px-0.5 text-[10px] leading-3.5',
                  !off.has(key) && 'text-muted-foreground',
                )}
                dir="auto"
                aria-hidden
              >
                {weight === undefined || off.has(key) ? name(key) : format.percent(weight)}
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function RegionLegend({ weights, className }: { weights?: boolean; className?: string }) {
  const t = useTranslations('regionsMap');
  return (
    <ul className={cn('flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground', className)}>
      <li className="flex items-center gap-2">
        <span className="size-3 rounded-[3px] bg-truth" aria-hidden />
        {t('paused')}
      </li>
      <li className="flex items-center gap-2">
        <span className="size-3 rounded-[3px] border border-input bg-card" aria-hidden />
        {weights ? t('controlShare') : t('control')}
      </li>
    </ul>
  );
}
