import type { ChannelRule } from '@/lib/api/types';

export const FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'referrer', 'landing'] as const;
export const OPS = ['equals', 'contains', 'starts'] as const;

/** A rule on screen. It keeps its identity while it is moved and edited. */
export interface DraftRule extends ChannelRule {
  id: string;
}

export const toDraft = (rules: readonly ChannelRule[]): DraftRule[] =>
  rules.map((rule, index) => ({ ...rule, id: `saved-${index}` }));

export const fromDraft = (rules: readonly DraftRule[]): ChannelRule[] =>
  rules.map(({ field, op, value, channel }) => ({ field, op, value: value.trim(), channel }));

export const isComplete = (rule: Pick<ChannelRule, 'value'>) => rule.value.trim() !== '';

export const sameRules = (a: readonly ChannelRule[], b: readonly ChannelRule[]) =>
  JSON.stringify(a) === JSON.stringify(b);

/** The list with one rule a place higher (-1) or lower (1). */
export function move<T>(items: readonly T[], from: number, by: -1 | 1): T[] {
  const to = from + by;
  if (to < 0 || to >= items.length) return [...items];
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

interface Seen {
  source: string;
  medium: string;
  campaign: string | null;
  referrer: string;
}

function landingOf(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return '/';
  }
}

/**
 * Place of the rule that decided. The API says that one of them did, not which; it compares without
 * regard to upper and lower case, and an empty part of the link never matches.
 */
export function decidingRule(rules: readonly ChannelRule[], seen: Seen, url: string): number {
  const parts: Record<ChannelRule['field'], string> = {
    utm_source: seen.source,
    utm_medium: seen.medium,
    utm_campaign: seen.campaign ?? '',
    referrer: seen.referrer,
    landing: landingOf(url),
  };
  return rules.findIndex((rule) => {
    const text = parts[rule.field].toLowerCase();
    const value = rule.value.trim().toLowerCase();
    if (!text || !value) return false;
    if (rule.op === 'equals') return text === value;
    return rule.op === 'starts' ? text.startsWith(value) : text.includes(value);
  });
}
