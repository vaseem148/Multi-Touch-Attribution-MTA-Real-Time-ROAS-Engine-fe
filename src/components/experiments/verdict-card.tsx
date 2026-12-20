'use client';

import { useTranslations } from 'next-intl';
import { ChannelLabel, useChannelName } from '@/components/channel';
import { IntervalPlot } from '@/components/charts/interval-plot';
import { Mark, type MarkKind } from '@/components/charts/marks';
import { Card } from '@/components/ui/card';
import type { Experiment, ExperimentResult } from '@/lib/api/types';
import { readingOf } from '@/lib/experiments';
import { useFormat } from '@/lib/use-format';

/** The result as one sentence, the numbers behind it on one scale, and what they say about reports. */
export function VerdictCard({ test, result }: { test: Experiment; result: ExperimentResult }) {
  const t = useTranslations('experiments.detail');
  const name = useChannelName();
  const format = useFormat();
  const reading = readingOf(result);
  const channel = name(test.channel);
  const money = (value: number) => format.money(value, { digits: 2 });
  const { iroas, platformRoas, attributedRoas, trueRoas } = result;
  const total = result.final ? null : test.endDay && test.startDay ? test : null;

  const notes: { kind: MarkKind; text: string }[] = [];
  if (reading.platform && typeof platformRoas === 'number') {
    notes.push({
      kind: 'claim',
      text: t(reading.platform === 'out' ? 'platformOut' : 'platformIn', {
        claim: format.ratio(platformRoas),
      }),
    });
  }
  if (reading.model && typeof attributedRoas === 'number') {
    const key = ({ low: 'modelLow', high: 'modelHigh', in: 'modelIn' } as const)[reading.model];
    notes.push({ kind: 'click', text: t(key, { model: format.ratio(attributedRoas) }) });
  }
  if (typeof trueRoas === 'number')
    notes.push({ kind: 'truth', text: t('truth', { truth: format.ratio(trueRoas) }) });

  return (
    <Card className="px-4 py-5 sm:px-6 sm:py-6" data-verdict={result.verdict}>
      <p className="eyebrow">
        {t('verdict')}
        {total ? (
          <span className="ms-2 text-warning">
            {t('soFar', {
              days: result.testDays,
              total: Math.round(
                (Date.parse(total.endDay ?? '') - Date.parse(total.startDay ?? '')) / 86_400_000,
              ),
            })}
            {'. '}
            {t('soFarNote')}
          </span>
        ) : null}
      </p>
      <h2 className="mt-2 max-w-4xl text-2xl leading-9 font-semibold text-balance ltr:tracking-tight">
        {reading.effect && typeof iroas === 'number'
          ? t('effect', { unit: format.money(1), channel, result: money(iroas) })
          : t('unclear', { channel })}
      </h2>
      <p className="mt-1.5 max-w-3xl text-[15px] leading-relaxed text-pretty text-muted-foreground">
        {reading.effect ? t('drop', { lift: format.percent(Math.abs(result.lift)) }) : t('noise')}
      </p>
      {typeof iroas === 'number' ? (
        <IntervalPlot
          className="mt-6"
          rows={[
            {
              key: test.channel,
              name: channel,
              label: (
                <span className="block">
                  <ChannelLabel channel={test.channel} />
                </span>
              ),
              measured: iroas,
              low: result.iroasLow ?? null,
              high: result.iroasHigh ?? null,
              click: attributedRoas,
              claim: platformRoas,
              truth: trueRoas,
            },
          ]}
        />
      ) : null}
      <ul className="mt-5 grid grid-cols-1 gap-x-8 gap-y-3 border-t pt-4 text-sm leading-relaxed md:grid-cols-2 xl:grid-cols-4">
        {typeof iroas === 'number' ? (
          <li className="flex items-start gap-2">
            <Mark kind="measured" className="mt-1" />
            <span>
              <span className="text-lg leading-6 font-semibold">{format.ratio(iroas)}</span>
              <span className="block text-[13px] text-muted-foreground tabular">
                {t('range', {
                  low: format.ratio(result.iroasLow),
                  high: format.ratio(result.iroasHigh),
                })}
              </span>
            </span>
          </li>
        ) : null}
        {notes.map((note) => (
          <li key={note.kind} className="flex items-start gap-2">
            <Mark kind={note.kind} className="mt-1" surface="var(--card)" />
            <span className="text-pretty">{note.text}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
