'use client';

import { ChevronRightIcon, PlusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ChannelLabel, useChannelName } from '@/components/channel';
import { Mark } from '@/components/charts/marks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import type { Calibration } from '@/lib/api/types';
import { byCatalog, PAID_MEDIA } from '@/lib/channels';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';

/** The factors behind the calibrated model, each with the experiment that measured it. */
export function ProofCard({ calibrations }: { calibrations: readonly Calibration[] }) {
  const t = useTranslations('attribution.proof');
  const name = useChannelName();
  const format = useFormat();
  const { canEdit } = useWorkspace();
  const tested = new Set(calibrations.map((item) => item.channel));
  const untested = PAID_MEDIA.filter((channel) => !tested.has(channel));
  return (
    <Card className="flex flex-col">
      <CardHeader title={t('title')} note={t('note')} />
      <CardContent className="flex flex-1 flex-col gap-5">
        {calibrations.length ? (
          <ul className="divide-y rounded-lg border">
            {[...calibrations]
              .sort((a, b) => byCatalog(a.channel, b.channel))
              .map((item) => {
                const body = (
                  <>
                    <ChannelLabel
                      channel={item.channel}
                      className="col-span-2 text-sm font-medium sm:col-span-1"
                    />
                    <span className="flex min-w-0 items-start gap-2">
                      <Mark kind="measured" className="mt-0.5" />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">
                          {t('factor', { factor: format.factor(item.factor) })}
                        </span>
                        <span className="block text-xs text-muted-foreground tabular">
                          {t('range', {
                            low: format.factor(item.low),
                            high: format.factor(item.high),
                          })}
                        </span>
                      </span>
                    </span>
                  </>
                );
                const layout =
                  'grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-3.5 py-2.5 sm:grid-cols-[1fr_15rem_1rem]';
                return (
                  <li key={item.id}>
                    {item.experimentId ? (
                      <Link
                        href={`/experiments/${item.experimentId}`}
                        aria-label={t('open', { channel: name(item.channel) })}
                        className={`${layout} transition-colors outline-none hover:bg-secondary/50 focus-visible:bg-secondary/60`}
                      >
                        {body}
                        <ChevronRightIcon
                          className="size-4 text-muted-foreground rtl:-scale-x-100"
                          aria-hidden
                        />
                      </Link>
                    ) : (
                      <div className={layout}>{body}</div>
                    )}
                  </li>
                );
              })}
          </ul>
        ) : null}
        {untested.length ? (
          <div className="mt-auto flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0 flex-1 basis-64">
              <p className="text-sm font-medium">{t('untested')}</p>
              <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">
                {t('untestedNote')}
              </p>
              <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]">
                {untested.map((channel) => (
                  <li key={channel}>
                    <ChannelLabel channel={channel} size="sm" />
                  </li>
                ))}
              </ul>
            </div>
            {canEdit ? (
              <Button asChild variant="outline" size="sm">
                <Link href="/experiments/new">
                  <PlusIcon aria-hidden />
                  {t('plan')}
                </Link>
              </Button>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
