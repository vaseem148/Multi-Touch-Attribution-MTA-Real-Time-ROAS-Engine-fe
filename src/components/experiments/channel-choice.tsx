'use client';

import { useTranslations } from 'next-intl';
import { ChannelSign, useChannelName } from '@/components/channel';
import { Mark } from '@/components/charts/marks';
import { Badge } from '@/components/ui/badge';
import { useRadioKeys } from '@/components/ui/tabs';
import { MARKETING } from '@/lib/channels';
import { useChannelFacts } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';

export interface ChannelFact {
  click: number | null;
  claim: number | null;
}

/** ROAS of the last 28 days per channel: from clicks, and as the platform claims it. */
export function useFacts(): Record<string, ChannelFact> {
  const rows = useChannelFacts().data?.rows ?? [];
  return Object.fromEntries(
    rows.map((row) => [row.channel, { click: row.roas, claim: row.platformRoas || null }]),
  );
}

export function ChannelChoice({
  value,
  tested,
  onChange,
}: {
  value: string | null;
  tested: ReadonlySet<string>;
  onChange: (channel: string) => void;
}) {
  const t = useTranslations('experiments.create');
  const name = useChannelName();
  const format = useFormat();
  const facts = useFacts();
  const options = MARKETING.map((channel) => ({ value: channel as string }));
  const keys = useRadioKeys(options, value ?? '', onChange);
  return (
    <div
      {...keys}
      role="radiogroup"
      aria-label={t('channel')}
      className="grid grid-cols-1 gap-2 sm:grid-cols-2 2xl:grid-cols-3"
    >
      {MARKETING.map((channel, index) => {
        const fact = facts[channel];
        const chosen = channel === value;
        return (
          <button
            key={channel}
            type="button"
            role="radio"
            aria-checked={chosen}
            data-value={channel}
            data-channel={channel}
            tabIndex={chosen || (!value && index === 0) ? 0 : -1}
            onClick={() => onChange(channel)}
            className="flex cursor-pointer items-center gap-3 rounded-lg border bg-background/50 px-3 py-2.5 text-start transition-colors outline-none hover:border-input focus-visible:ring-2 focus-visible:ring-ring/70 aria-checked:border-truth aria-checked:bg-truth-soft"
          >
            <ChannelSign channel={channel} size="lg" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">{name(channel)}</span>
                {tested.has(channel) ? <Badge tone="truth">{t('tested')}</Badge> : null}
              </span>
              <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground tabular">
                <span className="inline-flex items-center gap-0.5">
                  <Mark kind="click" className="-ms-1 size-3.5" />
                  {t('click', { value: format.ratio(fact?.click) })}
                </span>
                {fact && fact.claim === null ? (
                  t('noClaim')
                ) : (
                  <span className="inline-flex items-center gap-0.5">
                    <Mark kind="claim" className="size-3.5" />
                    {t('claim', { value: format.ratio(fact?.claim) })}
                  </span>
                )}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
