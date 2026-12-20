// Reading tracked events. Payloads are written by other people's pages and servers, so no field is
// trusted to be there or to have the expected type.
import type { TrackedEvent, TrackingHealth } from './api/types';

type Fields = Record<string, unknown> | null | undefined;
type EventBody = Pick<TrackedEvent, 'payload' | 'result'>;

const textOf = (from: Fields, key: string): string | null => {
  const value = from?.[key];
  if (typeof value === 'number') return String(value);
  return typeof value === 'string' && value ? value : null;
};
const numberOf = (from: Fields, key: string): number | null => {
  const value = from?.[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

const SOURCES = ['browser', 'server', 'demo'] as const;
/** Who sent the event. Whatever is not a browser or the simulation came through the signed API. */
export const sourceOf = ({ source }: Pick<TrackedEvent, 'source'>): (typeof SOURCES)[number] =>
  SOURCES.find((item) => item === source) ?? 'server';

/** The evidence for a channel, strongest first, in the order in which the API looks at it. */
export const EVIDENCE = ['rule', 'utm', 'click_id', 'referrer', 'nothing'] as const;
export type Evidence = (typeof EVIDENCE)[number];

export interface ReadEvent {
  channel: string | null;
  campaign: string | null;
  landing: string | null;
  engaged: boolean | null;
  why: Evidence | null;
  orderId: string | null;
  /** The stored order, when there is one to open. */
  order: number | null;
  /** In the smallest unit of the currency. */
  amount: number | null;
  identifiers: string[];
  refused: boolean;
}

export function readEvent({ payload, result }: EventBody): ReadEvent {
  const why = textOf(result, 'why');
  const identifiers = result?.identifiers;
  return {
    channel: textOf(result, 'channel'),
    campaign: textOf(result, 'campaign') ?? textOf(payload, 'campaign'),
    landing: textOf(payload, 'landing'),
    engaged: typeof payload.engaged === 'boolean' ? payload.engaged : null,
    why: EVIDENCE.find((step) => step === why) ?? null,
    orderId: textOf(result, 'orderId') ?? textOf(payload, 'orderId'),
    order: numberOf(result, 'order'),
    amount: numberOf(payload, 'grossMinor') ?? numberOf(payload, 'amountMinor'),
    identifiers: Array.isArray(identifiers)
      ? identifiers.filter((item): item is string => typeof item === 'string')
      : [],
    refused: payload.consent === false,
  };
}

export interface EvidenceStep {
  key: Evidence;
  state: 'decided' | 'empty' | 'unneeded';
  /** What the visit carried, as it was written. */
  found: string[];
}

/** Every kind of evidence for one visit, and which of them decided about the channel. */
export function evidenceOf(event: EventBody): EvidenceStep[] {
  const { why } = readEvent(event);
  if (!why) return [];
  const read = (...keys: string[]) => keys.flatMap((key) => textOf(event.payload, key) ?? []);
  const carried: Record<Evidence, string[]> = {
    rule: [],
    utm: read('source', 'medium', 'campaign'),
    click_id: read('clickId'),
    referrer: read('referrer'),
    nothing: [],
  };
  const at = EVIDENCE.indexOf(why);
  return EVIDENCE.map((key, index) => ({
    key,
    state: index === at ? 'decided' : index < at ? 'empty' : 'unneeded',
    found: carried[key],
  }));
}

type Hour = TrackingHealth['hours'][number];

/**
 * Stretches of at least `least` hours without a visit, as index ranges. Hours before the first visit
 * of all are not a gap: the shop had not started yet. The last hour is still running.
 */
export function gapsOf(hours: readonly Hour[], least = 2): { from: number; to: number }[] {
  const gaps: { from: number; to: number }[] = [];
  const first = hours.findIndex((hour) => hour.visits > 0);
  if (first < 0) return gaps;
  let start = first;
  hours.slice(0, -1).forEach((hour, index) => {
    if (index < first) return;
    if (hour.visits > 0) start = index + 1;
    else if (index + 1 - start === least) gaps.push({ from: start, to: index + 1 });
    else if (index + 1 - start > least) gaps[gaps.length - 1].to = index + 1;
  });
  return gaps;
}

/** A share for reading: never above 100%, and 100% only when nothing at all is missing. */
export const honestShare = (share: number) =>
  share >= 1 ? 1 : Math.min(0.999, Math.floor(share * 1_000) / 1_000);
