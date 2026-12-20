'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ChannelSign } from '@/components/channel';
import { BarList } from '@/components/charts/bar-list';
import { Change, Kpi } from '@/components/kpi';
import type { Answer, Fact } from '@/lib/api/types';
import { viewOf } from '@/lib/ask';
import { channelColor } from '@/lib/channels';
import { changeOf } from '@/lib/format';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';

function useFacts() {
  const format = useFormat();
  const { catalog } = useWorkspace();
  const value = ({ unit }: Pick<Fact, 'unit'>, number: number | null) => {
    if (unit === 'money') return format.money(number);
    if (unit === 'ratio') return format.ratio(number);
    if (unit === 'percent') return format.percent(number);
    return format.number(number);
  };
  /** Facts carry names, in the language of the question. The catalog knows which are channels. */
  const channelOf = (fact: Fact) =>
    catalog.channels.find(({ nameEn, nameAr }) => fact.label === nameEn || fact.label === nameAr)
      ?.key ?? null;
  const name = (fact: Fact): ReactNode => {
    const channel = channelOf(fact);
    return (
      <span className="inline-flex max-w-full min-w-0 items-center gap-2" title={fact.label}>
        {channel ? <ChannelSign channel={channel} size="sm" /> : null}
        <span className="truncate">
          <bdi>{fact.label}</bdi>
        </span>
      </span>
    );
  };
  return { value, channelOf, name };
}

/** The numbers of an answer, drawn the way that fits them. Every value is printed as well. */
export function FactsChart({ answer, className }: { answer: Answer; className?: string }) {
  const view = viewOf(answer);
  if (!view) return null;
  return (
    <div className={className} data-facts={view.kind}>
      {view.kind === 'tiles' ? <Tiles facts={view.tiles} /> : null}
      {view.kind === 'bars' ? (
        <div className="grid grid-cols-1 gap-4">
          <Bars answer={answer} facts={view.bars} />
          {view.tiles.length ? <Tiles facts={view.tiles} /> : null}
        </div>
      ) : null}
      {view.kind === 'swings' ? <Swings facts={view.swings} /> : null}
      {view.kind === 'moves' ? <Moves facts={view.moves} /> : null}
    </div>
  );
}

function Tiles({ facts }: { facts: readonly Fact[] }) {
  const t = useTranslations('ask.facts');
  const { value } = useFacts();
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
      {facts.map((fact) => (
        <Kpi
          key={fact.label}
          label={<bdi>{fact.label}</bdi>}
          value={value(fact, fact.value)}
          now={fact.previous === null ? undefined : fact.value}
          previous={fact.previous}
          good={fact.unit === 'money' && facts.indexOf(fact) > 0 ? 'neither' : 'up'}
          hint={
            fact.previous === null ? undefined : t('before', { value: value(fact, fact.previous) })
          }
        />
      ))}
    </div>
  );
}

function Bars({ answer, facts }: { answer: Answer; facts: readonly Fact[] }) {
  const t = useTranslations('ask.facts');
  const format = useFormat();
  const { workspace } = useWorkspace();
  const { value, name, channelOf } = useFacts();
  const target =
    answer.metric === 'roas' && facts[0].unit === 'ratio' ? workspace.targetRoas : null;
  const claims = answer.intent === 'claims';
  const top = Math.max(...facts.map((fact) => fact.value ?? 0), target ?? 0);
  return (
    <div>
      <BarList
        label={t('label')}
        max={top * 1.02}
        mark={target ?? undefined}
        rows={facts.map((fact, index) => {
          const channel = channelOf(fact);
          return {
            key: fact.label,
            label: name(fact),
            value: fact.value ?? 0,
            text: value(fact, fact.value),
            hint:
              fact.previous === null ? undefined : (
                <span className="max-sm:hidden">
                  {t('before', { value: value(fact, fact.previous) })}
                </span>
              ),
            // A claim is an outline everywhere, and what the shop really sold is not credit.
            outline: claims && index === 0,
            color: channel
              ? channelColor(channel)
              : claims && index === 1
                ? 'var(--foreground)'
                : 'var(--money)',
          };
        })}
      />
      {target === null ? null : (
        <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <span className="h-3.5 w-px bg-foreground/70" aria-hidden />
          {t('target', { value: format.ratio(target) })}
        </p>
      )}
    </div>
  );
}

// One grid for all rows, so the same length means the same amount in each of them.
const ROWS = 'grid grid-cols-[minmax(0,auto)_minmax(2.5rem,1fr)_auto] items-center gap-x-3';
const ROW = 'col-span-3 grid grid-cols-subgrid items-center text-sm';

/** Causes to the left and right of zero. The axis of numbers runs left to right in Arabic too. */
function Swings({ facts }: { facts: readonly Fact[] }) {
  const t = useTranslations('ask.facts');
  const format = useFormat();
  const { name } = useFacts();
  const most = Math.max(...facts.map((fact) => Math.abs(fact.value ?? 0)), Number.EPSILON);
  return (
    <div>
      <ul className={cn(ROWS, 'gap-y-2')} aria-label={t('label')}>
        {facts.map((fact) => {
          const value = fact.value ?? 0;
          const width = `${(Math.abs(value) / most) * 50}%`;
          return (
            <li key={fact.label} className={ROW}>
              {name(fact)}
              <span dir="ltr" className="relative block h-3" aria-hidden>
                <span className="absolute inset-0 rounded-[4px] bg-secondary/60" />
                <span
                  className={cn('absolute inset-y-0', value < 0 ? 'bg-critical' : 'bg-good')}
                  style={value < 0 ? { right: '50%', width } : { left: '50%', width }}
                />
                <span className="absolute -inset-y-1 left-1/2 w-px bg-axis" />
              </span>
              <span className="text-end font-medium tabular">{format.signed(value, 2)}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {(['lowered', 'raised'] as const).map((key) => (
          <span key={key} className="flex items-center gap-1.5">
            <span
              className={cn(
                'size-2.5 rounded-[3px]',
                key === 'lowered' ? 'bg-critical' : 'bg-good',
              )}
              aria-hidden
            />
            {t(key)}
          </span>
        ))}
      </p>
    </div>
  );
}

/** From today's spend per day (ring) to the planned one (disc). */
function Moves({ facts }: { facts: readonly Fact[] }) {
  const t = useTranslations('ask.facts');
  const { name, value } = useFacts();
  const most = Math.max(...facts.flatMap((fact) => [fact.value ?? 0, fact.previous ?? 0]), 1);
  const at = (amount: number | null) => `${((amount ?? 0) / most) * 100}%`;
  return (
    <div>
      <ul className={cn(ROWS, 'gap-y-2.5')} aria-label={t('label')}>
        {facts.map((fact) => {
          const [from, to] = [fact.previous ?? 0, fact.value ?? 0];
          return (
            <li key={fact.label} className={ROW}>
              {name(fact)}
              <span dir="ltr" className="relative mx-1.5 block h-3" aria-hidden>
                <span className="absolute inset-x-0 top-1/2 h-px bg-grid" />
                <span
                  className="absolute top-1/2 h-[3px] -translate-y-1/2 bg-money/40"
                  style={{ left: at(Math.min(from, to)), width: at(Math.abs(to - from)) }}
                />
                <span
                  className="absolute top-1/2 size-2.5 -translate-1/2 rounded-full border-2 border-claim bg-card"
                  style={{ left: at(from) }}
                />
                <span
                  className="absolute top-1/2 size-2.5 -translate-1/2 rounded-full bg-money"
                  style={{ left: at(to) }}
                />
              </span>
              <span className="flex items-center justify-end gap-2 text-end">
                <span className="text-xs text-muted-foreground tabular max-sm:hidden">
                  {t('move', { before: value(fact, from), after: value(fact, to) })}
                </span>
                <Change value={changeOf(to, from)} good="neither" />
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border-2 border-claim" aria-hidden />
          {t('today')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-money" aria-hidden />
          {t('plan')}
        </span>
      </p>
    </div>
  );
}
