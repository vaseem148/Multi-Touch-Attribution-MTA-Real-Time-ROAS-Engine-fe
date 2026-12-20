'use client';

import { ArrowRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import { ChannelLabel, ChannelSign } from '@/components/channel';
import { RegionTiles } from '@/components/figures/region-tiles';
import { channelColor } from '@/lib/channels';
import { factorsOf } from '@/lib/credit';
import { EXAMPLE, PAUSED } from '@/lib/story';
import { useFormat } from '@/lib/use-format';

const STEPS = [
  { key: 'record', Figure: Visits },
  { key: 'split', Figure: Split },
  { key: 'test', Figure: Pause },
  { key: 'correct', Figure: Factors },
] as const;

/** The way from a visit to a corrected number, told with the example order from the top. */
export function HowItWorks() {
  const t = useTranslations('landing.how');
  return (
    <ol className="grid grid-cols-1 overflow-hidden rounded-2xl border panel max-lg:divide-y sm:max-lg:grid-cols-2 lg:grid-cols-4 lg:divide-x">
      {STEPS.map(({ key, Figure }, index) => (
        <li key={key} className="p-5 sm:p-6">
          <div className="grid h-32 content-center" aria-hidden>
            <Figure />
          </div>
          <h3 className="mt-5 flex items-baseline gap-2 text-[15px] font-semibold">
            <span className="font-mono text-xs font-medium text-muted-foreground">{index + 1}</span>
            {t(`${key}.title`)}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">
            {t(`${key}.body`)}
          </p>
        </li>
      ))}
    </ol>
  );
}

function Visits() {
  return (
    <div className="flex items-center">
      {EXAMPLE.steps.map((step, index) => (
        <Fragment key={step.key}>
          {index ? <span className="h-0.5 max-w-8 min-w-2 flex-1 bg-axis" /> : null}
          <ChannelSign channel={step.channel} size="lg" />
        </Fragment>
      ))}
    </div>
  );
}

function Split() {
  return (
    <div className="flex h-9 gap-0.5 overflow-hidden rounded-md">
      {EXAMPLE.steps.map((step) => (
        <span
          key={step.key}
          className="min-w-1"
          style={{
            flexGrow: step.credit.markov ?? 0,
            flexBasis: 0,
            background: channelColor(step.channel),
          }}
        />
      ))}
    </div>
  );
}

function Pause() {
  return <RegionTiles paused={PAUSED} size="sm" className="max-w-48" />;
}

function Factors() {
  const format = useFormat();
  const factors = factorsOf(EXAMPLE.steps);
  return (
    <ul className="grid gap-3">
      {EXAMPLE.steps.map((step, index) =>
        factors[index] ? (
          <li key={step.key} className="flex items-center gap-2 text-sm">
            <ChannelLabel channel={step.channel} className="min-w-0 flex-1" />
            <ArrowRightIcon
              className="size-3.5 shrink-0 text-muted-foreground rtl:-scale-x-100"
              aria-hidden
            />
            <span className="font-semibold text-truth-text tabular">
              {format.factor(factors[index])}
            </span>
          </li>
        ) : null,
      )}
    </ul>
  );
}
