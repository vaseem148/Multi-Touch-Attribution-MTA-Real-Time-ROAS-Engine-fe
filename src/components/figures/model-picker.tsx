'use client';

import { useTranslations } from 'next-intl';
import { Mark } from '@/components/charts/marks';
import { useRadioKeys } from '@/components/ui/tabs';
import { type Model, MODELS } from '@/lib/api/types';
import { cn } from '@/lib/utils';

/** Fixed rules, models that learn from journeys, and the one that experiments correct. */
export const MODEL_GROUPS = [
  {
    key: 'rules',
    models: ['first_touch', 'last_touch', 'last_non_direct', 'linear', 'position', 'time_decay'],
  },
  { key: 'learned', models: ['markov', 'shapley'] },
  { key: 'tested', models: ['calibrated'] },
] as const satisfies readonly { key: string; models: readonly Model[] }[];

export function ModelPicker({
  value,
  onChange,
  models = MODELS,
  grouped = true,
  className,
}: {
  value: Model;
  onChange: (model: Model) => void;
  models?: readonly Model[];
  grouped?: boolean;
  className?: string;
}) {
  const t = useTranslations('models');
  const options = MODELS.filter((model) => models.includes(model)).map((model) => ({
    value: model,
  }));
  const keys = useRadioKeys(options, value, onChange);
  return (
    <div
      {...keys}
      role="radiogroup"
      aria-label={t('pick')}
      className={cn('flex flex-wrap gap-x-5 gap-y-3', className)}
    >
      {MODEL_GROUPS.map((group) => {
        const shown = group.models.filter((model) => models.includes(model));
        if (!shown.length) return null;
        return (
          <div key={group.key} className="min-w-0">
            {grouped ? (
              <p className="mb-1.5 eyebrow" aria-hidden>
                {t(`group.${group.key}`)}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-1.5">
              {shown.map((model) => (
                <button
                  key={model}
                  type="button"
                  role="radio"
                  data-value={model}
                  data-model={model}
                  aria-checked={model === value}
                  tabIndex={model === value ? 0 : -1}
                  onClick={() => onChange(model)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border bg-card px-2.5 text-[13px] font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:border-input hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/70 aria-checked:border-transparent aria-checked:bg-primary aria-checked:text-primary-foreground"
                >
                  {model === 'calibrated' ? <Mark kind="measured" className="size-3.5" /> : null}
                  {t(`name.${model}`)}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
