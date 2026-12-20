'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ChannelLabel, useChannelName } from '@/components/channel';
import { BarList } from '@/components/charts/bar-list';
import { IntervalPlot } from '@/components/charts/interval-plot';
import type { Model } from '@/lib/api/types';
import { ACCURACY, EXPERIMENTS, PLANS } from '@/lib/story';
import { useFormat } from '@/lib/use-format';

const accuracyOf = (model: Model) => ACCURACY.find((item) => item.model === model)?.value ?? null;
const testOf = (channel: string) => EXPERIMENTS.find((item) => item.channel === channel);
const planOf = (model: Model) => PLANS.find((item) => item.model === model);

/** Three results of the simulated shop, each with one sentence that says what to see in it. */
export function Proof() {
  return (
    <div className="grid grid-cols-1 gap-14 lg:gap-20">
      <Tests />
      <Plans />
      <Accuracy />
    </div>
  );
}

function Tests() {
  const t = useTranslations('landing.proof.tests');
  const name = useChannelName();
  const format = useFormat();
  const tiktok = testOf('tiktok');
  const brand = testOf('google_brand');
  return (
    <Row
      title={t('title')}
      body={t('body')}
      point={t('point', {
        click: format.ratio(tiktok?.click),
        measured: format.ratio(tiktok?.measured),
        truth: format.ratio(tiktok?.truth),
        claim: format.ratio(brand?.claim),
      })}
    >
      <IntervalPlot
        rows={EXPERIMENTS.map(({ channel, ...values }) => ({
          key: channel,
          name: name(channel),
          label: <ChannelLabel channel={channel} />,
          ...values,
        }))}
      />
    </Row>
  );
}

function Plans() {
  const t = useTranslations('landing.proof.plans');
  const tm = useTranslations('models.name');
  const format = useFormat();
  const losses = PLANS.filter((plan) => plan.model !== 'calibrated').map((plan) => -plan.earned);
  const corrected = planOf('calibrated');
  return (
    <Row
      title={t('title')}
      body={t('body')}
      point={t('point', {
        least: format.money(Math.min(...losses)),
        most: format.money(Math.max(...losses)),
        earned: format.money(corrected?.earned),
        promised: format.money(corrected?.promised),
      })}
    >
      <IntervalPlot
        rows={PLANS.map((plan) => ({
          key: plan.model,
          name: tm(plan.model),
          label: tm(plan.model),
          claim: plan.promised,
          truth: plan.earned,
          measured: null,
          low: null,
          high: null,
        }))}
        words={{
          title: t('figure'),
          axis: t('axis'),
          labels: { claim: t('promised'), truth: t('earned') },
          text: (value) => format.money(value, { signed: true, digits: 0 }),
          tick: format.compact,
        }}
      />
    </Row>
  );
}

function Accuracy() {
  const t = useTranslations('landing.proof.accuracy');
  const tm = useTranslations('models.name');
  const format = useFormat();
  return (
    <Row
      title={t('title')}
      body={t('body')}
      point={t('point', {
        before: format.percent(accuracyOf('shapley'), 1),
        after: format.percent(accuracyOf('calibrated'), 1),
      })}
    >
      <BarList
        label={t('title')}
        max={1}
        rows={[...ACCURACY]
          .sort((a, b) => b.value - a.value)
          .map(({ model, value }) => ({
            key: model,
            label: tm(model),
            value,
            text: format.percent(value, 1),
            color: model === 'calibrated' ? 'var(--money)' : 'var(--click)',
          }))}
      />
    </Row>
  );
}

function Row({
  title,
  body,
  point,
  children,
}: {
  title: string;
  body: string;
  point: string;
  children: ReactNode;
}) {
  return (
    <section className="grid grid-cols-1 items-center gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
      <div>
        <h3 className="text-xl leading-7 font-semibold text-balance ltr:tracking-tight">{title}</h3>
        <p className="mt-2.5 text-[15px] leading-relaxed text-pretty text-muted-foreground">
          {body}
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-pretty">{point}</p>
      </div>
      <div className="min-w-0 rounded-xl border panel p-4 sm:p-6">{children}</div>
    </section>
  );
}
