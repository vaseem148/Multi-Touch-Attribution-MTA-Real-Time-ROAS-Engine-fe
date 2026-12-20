'use client';

import { MonitorIcon, SmartphoneIcon, TabletIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { ChannelSign, useChannelName } from '@/components/channel';
import type { Model } from '@/lib/api/types';
import { channelColor } from '@/lib/channels';
import { ribbonPath } from '@/lib/charts/scale';
import { creditOf, type CreditStep, factorsOf, modelsOf, slices } from '@/lib/credit';
import { useTween } from '@/lib/hooks/use-tween';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { ModelPicker } from './model-picker';

const ROW = 62;
const SMALL_ROW = 50;
/** The ribbons are drawn on a fixed canvas and stretched sideways to the room there is. */
const CANVAS = 100;

const FORMS = { mobile: SmartphoneIcon, tablet: TabletIcon, desktop: MonitorIcon };

/**
 * One order and the visits before it. The value of the order is the block at the end; a ribbon per
 * visit shows how much of it the model gives to that visit. Switching the model moves the money.
 */
export function CreditFigure({
  steps,
  total,
  model,
  caption,
  className,
}: {
  steps: readonly CreditStep[];
  total: number;
  model: Model;
  /** Under the amount in the block, such as the number of the order. */
  caption?: string;
  className?: string;
}) {
  const t = useTranslations('credit');
  const name = useChannelName();
  const format = useFormat();
  const id = useId().replace(/\W/g, '');
  const view = creditOf(steps, model, total);
  const factors = model === 'calibrated' ? factorsOf(steps) : steps.map(() => null);
  // The row for "bought without an ad" keeps its place in every model, so nothing jumps.
  const keepsRest = creditOf(steps, 'calibrated', total).rest > 0 && modelsOf(steps).length > 0;
  const hasRest = keepsRest || view.rest > 0;
  const tweened = useTween([...view.values, view.rest]);
  const values = hasRest ? tweened : tweened.slice(0, steps.length);

  const row = steps.length > 6 ? SMALL_ROW : ROW;
  const height = row * Math.max(values.length, 2);
  const block = slices(values, total, height);
  const most = Math.max(total, ...values, 1);
  const several = new Set(steps.map((step) => step.device ?? 1)).size > 1;

  return (
    <div className={cn('flex items-stretch', className)} data-credit-model={model}>
      <ol className="min-w-0 flex-1">
        {values.map((value, index) => {
          const step = steps.at(index);
          const Form = step?.form && step.form in FORMS ? FORMS[step.form as 'mobile'] : null;
          const factor = factors[index];
          const dim = value < 0.02;
          return (
            <li
              key={step?.key ?? 'rest'}
              data-credit={step?.channel ?? 'rest'}
              className="flex items-center gap-3"
              style={{ height: row }}
            >
              <ChannelSign
                channel={step?.channel ?? 'baseline'}
                size={row === ROW ? 'lg' : 'md'}
                className={cn('transition-opacity', dim && 'opacity-60')}
              />
              {/* Little room on a phone: the amount moves under the name, and the date goes. */}
              <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-3">
                <span className="min-w-0 sm:flex-1">
                  <span className="line-clamp-2 text-sm leading-[1.125rem] font-medium sm:line-clamp-1 sm:leading-5">
                    {step ? (step.name ?? name(step.channel)) : t('rest')}
                  </span>
                  <span className="hidden items-center gap-1.5 text-xs leading-4 text-muted-foreground sm:flex">
                    {Form ? <Form className="size-3 shrink-0" aria-hidden /> : null}
                    {several && step?.device ? (
                      <span className="shrink-0">{t('device', { number: step.device })}</span>
                    ) : null}
                    <span className="truncate" dir="auto">
                      {step ? (step.hint ?? format.dateTime(step.at)) : t('restHint')}
                    </span>
                  </span>
                </span>
                <span className="shrink-0 pe-2 sm:text-end">
                  <span
                    className={cn(
                      'block text-sm leading-5 font-semibold tabular transition-colors',
                      dim && 'font-normal text-muted-foreground',
                    )}
                  >
                    {format.money(value)}
                  </span>
                  {factor ? (
                    <span className="hidden text-[11px] leading-4 font-medium text-truth-text tabular sm:block">
                      {format.factor(factor)}
                    </span>
                  ) : null}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <svg
        viewBox={`0 0 ${CANVAS} ${height}`}
        preserveAspectRatio="none"
        className="w-[22%] max-w-56 min-w-14 shrink-0 rtl:-scale-x-100"
        style={{ height }}
        aria-hidden
      >
        <defs>
          {values.map((_, index) => (
            <linearGradient key={index} id={`${id}${index}`}>
              <stop offset="0%" stopColor={channelColor(steps.at(index)?.channel ?? 'baseline')} />
              <stop offset="100%" stopColor="var(--money-strong)" />
            </linearGradient>
          ))}
        </defs>
        {values.map((value, index) => {
          const centre = row * (index + 0.5);
          const size = (value / most) * (row - 12);
          const to = block[index];
          if (value < 0.02) {
            return (
              <path
                key={index}
                d={`M0,${centre}H10`}
                stroke="var(--axis)"
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
              />
            );
          }
          const gap = Math.min(1, (to.bottom - to.top) / 3);
          return (
            <path
              key={index}
              d={ribbonPath(
                {
                  x: 0,
                  top: centre - Math.max(size, 1.5) / 2,
                  bottom: centre + Math.max(size, 1.5) / 2,
                },
                { x: CANVAS, top: to.top + gap, bottom: to.bottom - gap },
              )}
              fill={`url(#${id}${index})`}
              opacity={steps.at(index) ? 0.72 : 0.4}
            />
          );
        })}
      </svg>
      <div
        className="grid w-20 shrink-0 place-content-center rounded-lg bg-money-strong px-1.5 text-center text-money-ink shadow-[inset_0_1px_0_rgb(255_255_255/40%)] sm:w-28"
        style={{ height }}
      >
        <span className="text-[11px] leading-4 font-medium opacity-80">{t('order')}</span>
        <span className="text-[15px] leading-6 font-bold sm:text-lg">{format.money(total)}</span>
        {caption ? (
          <span className="mt-0.5 font-mono text-[10px] leading-4 break-all opacity-75" dir="ltr">
            {caption}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** The figure with a choice of model and one sentence about what the model does. */
export function CreditExplorer({
  steps,
  total,
  caption,
  start = 'last_touch',
  className,
}: {
  steps: readonly CreditStep[];
  total: number;
  caption?: string;
  start?: Model;
  className?: string;
}) {
  const t = useTranslations('models');
  const tc = useTranslations('credit');
  const name = useChannelName();
  const format = useFormat();
  const models = modelsOf(steps);
  const [chosen, setModel] = useState<Model>(start);
  const model = models.includes(chosen) ? chosen : (models.at(-1) ?? chosen);
  const { over } = creditOf(steps, model, total);
  const factors = factorsOf(steps);
  const raised = steps.find((_, index) => (factors[index] ?? 0) > 1);
  return (
    <div className={className}>
      <ModelPicker value={model} onChange={setModel} models={models} />
      <p className="mt-4 mb-5 min-h-11 max-w-2xl text-sm leading-relaxed" aria-live="polite">
        {t(`how.${model}`)}
        {over && raised ? (
          <span className="text-muted-foreground">
            {' '}
            {tc('over', {
              channel: name(raised.channel),
              factor: format.factor(factors[steps.indexOf(raised)]),
            })}
          </span>
        ) : null}
      </p>
      <CreditFigure steps={steps} total={total} model={model} caption={caption} />
    </div>
  );
}
