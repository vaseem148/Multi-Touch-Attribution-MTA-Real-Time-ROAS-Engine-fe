'use client';

import { CheckIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useChannelName } from '@/components/channel';
import { ConfirmButton } from '@/components/confirm';
import { Locked } from '@/components/states';
import { Card } from '@/components/ui/card';
import type { Experiment, ExperimentResult } from '@/lib/api/types';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';
import { useExperimentActions } from './use-actions';

/** From measurement to credit: one click teaches the calibrated model what the test found. */
export function CreditCard({ test, result }: { test: Experiment; result: ExperimentResult }) {
  const t = useTranslations('experiments.detail.apply');
  const tc = useTranslations('common');
  const format = useFormat();
  const channel = useChannelName()(test.channel);
  const { canEdit } = useWorkspace();
  const { use, stopUsing } = useExperimentActions(test);
  const { calibration } = result;
  if (!calibration) return null;
  const factor = format.factor(calibration.factor);
  const ready = result.final || test.status === 'stopped';
  return (
    <Card className="flex flex-wrap items-center gap-x-6 gap-y-4 border-money/30 px-4 py-4 sm:px-6">
      <p className="text-3xl font-semibold text-money-text tabular" data-factor>
        {factor}
      </p>
      <div className="min-w-0 flex-1 basis-72">
        <h2 className="flex flex-wrap items-center gap-2 text-[15px] leading-6 font-semibold">
          {test.calibrated ? (
            <>
              <CheckIcon className="size-4 text-good" aria-hidden />
              {t('used')}
            </>
          ) : (
            t('title')
          )}
        </h2>
        <p className="mt-0.5 max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground">
          {test.calibrated ? t('usedBody', { channel, factor }) : t('body', { channel, factor })}
          {!test.calibrated && result.verdict === 'unclear' ? ` ${t('soft')}` : null}
        </p>
        {!ready && test.endDay ? (
          <p className="mt-1 text-[13px] text-warning">
            {t('wait', { date: format.dateYear(test.endDay) })}
          </p>
        ) : null}
      </div>
      {!canEdit ? (
        <Locked className="max-w-56">{tc('viewerOnly')}</Locked>
      ) : test.calibrated ? (
        <ConfirmButton
          action="stop-using"
          title={t('stopTitle', { channel })}
          body={t('stopBody')}
          confirm={t('stop')}
          onConfirm={stopUsing}
        >
          {t('stop')}
        </ConfirmButton>
      ) : (
        <ConfirmButton
          action="use-result"
          variant="money"
          confirmVariant="money"
          disabled={!ready}
          title={t('title')}
          body={t('body', { channel, factor })}
          confirm={t('action')}
          onConfirm={use}
        >
          {t('action')}
        </ConfirmButton>
      )}
    </Card>
  );
}
