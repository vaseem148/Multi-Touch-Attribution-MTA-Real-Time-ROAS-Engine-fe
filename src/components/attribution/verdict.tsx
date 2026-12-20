'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Mark, type MarkKind } from '@/components/charts/marks';
import { Card } from '@/components/ui/card';
import { CLICK_MODELS, type ModelsReport } from '@/lib/api/types';
import { clickAgreement } from '@/lib/attribution';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

/** The point of the page in three numbers on one scale: agreement is not accuracy. */
export function Verdict({ report }: { report: ModelsReport }) {
  const t = useTranslations('attribution.verdict');
  const format = useFormat();
  const agree = clickAgreement(report.revenue);
  const { accuracy } = report;
  const grades = accuracy
    ? CLICK_MODELS.flatMap((model) => accuracy[model] ?? []).sort((a, b) => a - b)
    : [];
  const [worst, best] = [grades.at(0), grades.at(-1)];
  return (
    <Card className="px-4 py-5 sm:px-6 sm:py-6">
      <h2 className="text-xl leading-7 font-semibold text-balance ltr:tracking-tight">
        {accuracy ? t('title') : t('titleReal')}
      </h2>
      <div className={cn('mt-5 grid grid-cols-1 gap-x-10 gap-y-6', accuracy && 'md:grid-cols-3')}>
        <Meter
          mark="click"
          value={format.percent(agree)}
          label={t('agree')}
          hint={t('agreeHint')}
          to={agree ?? 0}
          color="var(--click)"
        />
        {worst !== undefined && best !== undefined ? (
          <Meter
            mark="truth"
            value={t('rightValue', { low: format.percent(worst), high: format.percent(best) })}
            label={t('right')}
            hint={t('rightHint')}
            to={best}
            color="var(--truth)"
          >
            {grades.map((grade, index) => (
              <span
                key={index}
                className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground"
                style={{ insetInlineStart: `${grade * 100}%` }}
              />
            ))}
          </Meter>
        ) : null}
        {accuracy?.calibrated !== undefined ? (
          <Meter
            mark="money"
            value={format.percent(accuracy.calibrated)}
            label={t('calibrated')}
            hint={t('calibratedHint', { count: report.calibrations.length })}
            to={accuracy.calibrated}
            color="var(--money)"
          />
        ) : null}
      </div>
      <div className="mt-6 grid gap-x-10 gap-y-1 border-t pt-4 text-sm leading-relaxed md:grid-cols-3">
        <h3 className="font-semibold">{t('why')}</h3>
        <p className="max-w-3xl text-pretty text-muted-foreground md:col-span-2">{t('whyBody')}</p>
      </div>
    </Card>
  );
}

function Meter({
  mark,
  value,
  label,
  hint,
  to,
  color,
  children,
}: {
  mark: MarkKind;
  value: string;
  label: string;
  hint: string;
  to: number;
  color: string;
  children?: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="flex flex-wrap items-baseline gap-x-2.5">
        <span className="text-[32px] leading-10 font-semibold whitespace-nowrap ltr:tracking-tight">
          {value}
        </span>
        <span className="text-sm font-medium">{label}</span>
      </p>
      <div className="relative mt-3 h-2 rounded-full bg-secondary" aria-hidden>
        <span
          className="absolute inset-y-0 start-0 rounded-full"
          style={{ width: `${to * 100}%`, background: color }}
        />
        {children}
      </div>
      <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-4 text-muted-foreground">
        <Mark kind={mark} className="size-4" />
        {hint}
      </p>
    </div>
  );
}
