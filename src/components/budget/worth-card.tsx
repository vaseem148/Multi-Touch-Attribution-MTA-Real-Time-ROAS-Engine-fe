'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Mark, MarkGlyph } from '@/components/charts/marks';
import { ConfirmButton } from '@/components/confirm';
import { Locked } from '@/components/states';
import { Badge, type Tone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import type { Plan } from '@/lib/api/types';
import { niceTicks } from '@/lib/charts/scale';
import { movedSpend, verdictOf } from '@/lib/plans';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';

const TONES: Record<ReturnType<typeof verdictOf>, Tone> = {
  likely: 'good',
  open: 'warning',
  unlikely: 'critical',
};

/** The promise of the model that made the plan beside the judgement of the experiments. */
export function WorthCard({
  plan,
  untested,
  onUse,
}: {
  plan: Plan;
  /** Channels of the plan that no experiment has measured. */
  untested: number;
  onUse: () => Promise<unknown>;
}) {
  const t = useTranslations('budget.worth');
  const tu = useTranslations('budget.use');
  const tc = useTranslations('common');
  const tm = useTranslations('models.name');
  const format = useFormat();
  const { workspace, canEdit } = useWorkspace();
  const corrected = plan.model === 'calibrated';
  const verdict = verdictOf(plan.chance);
  const same = movedSpend(plan.rows) < 1;
  const why = !plan.checked
    ? t('unchecked')
    : corrected
      ? t('whyTested', { open: untested })
      : plan.gain.expected < 0
        ? t('whyWorse')
        : plan.gain.expected < plan.claimedGain
          ? t('whyLess')
          : t('whyMore');

  return (
    <Card className="flex flex-col" data-worth={Math.round(plan.gain.expected)}>
      <CardHeader title={t('title')} />
      <CardContent className="flex flex-1 flex-col">
        {corrected ? null : (
          <Figure
            sign={<Mark kind="claim" />}
            label={t('promised', { model: tm(plan.model) })}
            value={format.money(plan.claimedGain, { signed: true, digits: 0 })}
            unit={t('perDay')}
            className="mb-4 border-b pb-4"
          />
        )}
        <Figure
          large
          sign={<Mark kind={plan.checked ? 'measured' : 'money'} />}
          label={plan.checked ? t('judged') : t('expected')}
          value={format.money(plan.gain.expected, { signed: true, digits: 0 })}
          unit={t('perDay')}
        />
        <GainFigure plan={plan} promise={!corrected} />
        <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground tabular">
          {t('range', {
            low: format.money(plan.gain.low, { signed: true, digits: 0 }),
            high: format.money(plan.gain.high, { signed: true, digits: 0 }),
          })}
        </p>

        <div className="mt-4 border-t pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="text-sm">{t('chance')}</p>
            <p className="flex items-center gap-2">
              <span className="text-lg leading-7 font-semibold tabular">
                {format.percent(plan.chance)}
              </span>
              {plan.checked && !same ? <Badge tone={TONES[verdict]}>{t(verdict)}</Badge> : null}
            </p>
          </div>
          <span aria-hidden className="mt-2 flex h-2 gap-0.5 overflow-hidden rounded-full">
            <span
              className="rounded-s-full bg-truth transition-[width] duration-500"
              style={{ width: `${plan.chance * 100}%` }}
            />
            <span className="flex-1 rounded-e-full bg-secondary" />
          </span>
        </div>

        <p className="mt-4 text-[13px] leading-5 text-pretty text-muted-foreground">{why}</p>
        {plan.checked ? null : (
          <Button asChild variant="link" size="sm" className="mt-1 self-start">
            <Link href="/experiments/new">{t('planTest')}</Link>
          </Button>
        )}

        <div className="mt-auto pt-5">
          {!workspace.isSimulated ? (
            <p className="text-[13px] leading-5 text-pretty text-muted-foreground">{tu('real')}</p>
          ) : canEdit ? (
            <ConfirmButton
              action="use-budgets"
              variant="outline"
              className="w-full"
              title={tu('title')}
              body={
                <>
                  <p>{tu('body')}</p>
                  {plan.checked && plan.gain.expected < 0 ? (
                    <p className="text-critical">{tu('worse')}</p>
                  ) : null}
                </>
              }
              confirm={tu('confirm')}
              confirmVariant="money"
              onConfirm={onUse}
              disabled={same}
            >
              {tu('open')}
            </ConfirmButton>
          ) : (
            <Locked>{tc('viewerOnly')}</Locked>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Figure({
  sign,
  label,
  value,
  unit,
  large = false,
  className,
}: {
  sign: ReactNode;
  label: string;
  value: string;
  unit: string;
  large?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="flex items-center gap-1.5 text-[13px] leading-5 text-muted-foreground">
        {sign}
        {label}
      </p>
      <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
        <span
          className={cn(
            'font-semibold ltr:tracking-tight',
            large ? 'text-[38px] leading-[2.9rem]' : 'text-2xl leading-8',
          )}
        >
          {value}
        </span>
        <span className="text-sm text-muted-foreground">{unit}</span>
      </p>
    </div>
  );
}

/** Both numbers on one axis with zero, so it is clear on which side of "no change" they are. */
function GainFigure({ plan, promise }: { plan: Plan; promise: boolean }) {
  const t = useTranslations('budget.worth');
  const format = useFormat();
  const { low, high, expected } = plan.gain;
  const values = [low, high, expected, 0, ...(promise ? [plan.claimedGain] : [])];
  const ticks = niceTicks(Math.min(...values), Math.max(...values), 4);
  const [first, last] = [ticks[0], ticks.at(-1) ?? 1];
  const at = (value: number) => `${((value - first) / (last - first || 1)) * 100}%`;
  return (
    <figure dir="ltr" className="mt-3" aria-label={t('figure')}>
      <div className="relative h-9" aria-hidden>
        {ticks.map((tick) => (
          <span
            key={tick}
            className={cn(
              'absolute inset-y-0 w-px',
              tick === 0 ? 'bg-muted-foreground' : 'bg-grid',
            )}
            style={{ left: at(tick) }}
          />
        ))}
        <span
          className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-truth/25 transition-all duration-500"
          style={{ left: at(low), right: `calc(100% - ${at(high)})` }}
        />
        {promise ? <Sign kind="claim" left={at(plan.claimedGain)} /> : null}
        <Sign kind={plan.checked ? 'measured' : 'money'} left={at(expected)} />
      </div>
      <div className="relative h-4" aria-hidden>
        {ticks.map((tick, index) => (
          <span
            key={tick}
            className={cn(
              'absolute top-0.5 -translate-x-1/2 text-[11px] leading-4 text-muted-foreground tabular',
              index === 0 && 'translate-x-0',
              index === ticks.length - 1 && '-translate-x-full',
            )}
            style={{ left: at(tick) }}
          >
            {format.compact(tick)}
          </span>
        ))}
      </div>
    </figure>
  );
}

const Sign = ({ kind, left }: { kind: 'claim' | 'measured' | 'money'; left: string }) => (
  <svg
    viewBox="0 0 20 20"
    className="absolute top-1/2 size-5 -translate-1/2 transition-[left] duration-500"
    style={{ left }}
  >
    <MarkGlyph kind={kind} x={10} y={10} r={5.5} />
  </svg>
);
