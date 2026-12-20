'use client';

import { CheckIcon, Loader2Icon, MapPinOffIcon, TriangleAlertIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { RegionTiles } from '@/components/figures/region-tiles';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useRadioKeys } from '@/components/ui/tabs';
import type { Design } from '@/lib/api/types';
import { useFormat } from '@/lib/use-format';

/** Groups of regions that could lose the ads, each with what it can prove and what it costs. */
export function RegionChoice({
  designs,
  claim,
  value,
  onChange,
}: {
  designs: readonly Design[];
  claim: number | null;
  value: number;
  onChange: (index: number) => void;
}) {
  const t = useTranslations('experiments.create');
  const format = useFormat();
  const options = designs.map((_, index) => ({ value: String(index) }));
  const keys = useRadioKeys(options, String(value), (next) => onChange(Number(next)));
  const least = designs[value]?.detectableRoas ?? null;
  const sharp = claim === null || least === null ? null : least <= claim;
  return (
    <>
      <div {...keys} role="radiogroup" aria-label={t('regions')} className="grid gap-2">
        {designs.map((design, index) => {
          const chosen = index === value;
          return (
            <button
              key={design.regions.join()}
              type="button"
              role="radio"
              aria-checked={chosen}
              data-value={index}
              data-design={index}
              tabIndex={chosen ? 0 : -1}
              onClick={() => onChange(index)}
              className="grid cursor-pointer grid-cols-1 items-center gap-x-6 gap-y-3 rounded-lg border bg-background/50 p-3 text-start transition-colors outline-none hover:border-input focus-visible:ring-2 focus-visible:ring-ring/70 aria-checked:border-truth aria-checked:bg-truth-soft sm:grid-cols-[11rem_1fr]"
            >
              <RegionTiles paused={design.regions} size="sm" className="w-full max-sm:max-w-52" />
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  <span className="text-sm font-semibold">
                    {t('option', { number: index + 1 })}
                  </span>
                  {index === 0 ? <Badge tone="truth">{t('sharpest')}</Badge> : null}
                  {chosen ? <CheckIcon className="size-4 text-truth-text" aria-hidden /> : null}
                </span>
                <span className="mt-2 grid grid-cols-2 gap-x-5 gap-y-2 md:grid-cols-3">
                  <Fact label={t('smallest')} value={format.percent(design.mde, 1)} />
                  <Fact label={t('roas')} value={format.ratio(design.detectableRoas)} />
                  <Fact label={t('share')} value={format.percent(design.share)} />
                  <Fact label={t('risk')} value={format.money(design.revenueAtRisk)} />
                  <Fact label={t('saved')} value={format.money(design.spendSaved)} />
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {sharp === null || claim === null ? null : (
        <p className="mt-3 flex items-start gap-2 text-[13px] leading-5" data-sharp={sharp}>
          {sharp ? (
            <CheckIcon className="mt-0.5 size-4 shrink-0 text-good" aria-hidden />
          ) : (
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          )}
          {t(sharp ? 'enough' : 'blunt', { claim: format.ratio(claim) })}
        </p>
      )}
    </>
  );
}

const Fact = ({ label, value }: { label: string; value: string }) => (
  <span className="min-w-0">
    <span className="block text-xs leading-4 text-muted-foreground">{label}</span>
    <span className="block text-sm leading-5 font-medium tabular">{value}</span>
  </span>
);

export function RegionsLoading() {
  const t = useTranslations('experiments.create');
  return (
    <div aria-busy="true">
      <p className="mb-3 flex items-center gap-2 text-[13px] text-muted-foreground" role="status">
        <Loader2Icon className="size-3.5 animate-spin" aria-hidden />
        {t('searching')}
      </p>
      <div className="grid gap-2">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-34 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function NoPlan() {
  const t = useTranslations('experiments.create');
  return (
    <div
      data-no-plan
      className="flex gap-3 rounded-lg border border-dashed p-4 text-sm leading-relaxed"
    >
      <MapPinOffIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
      <div>
        <p className="font-semibold">{t('noPlan')}</p>
        <p className="mt-1 text-pretty text-muted-foreground">{t('noPlanBody')}</p>
      </div>
    </div>
  );
}
