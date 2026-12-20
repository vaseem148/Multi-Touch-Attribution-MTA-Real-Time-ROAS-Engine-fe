// Questions and answers: which language to answer in, and which small chart fits the numbers.
import type { Answer, Fact } from './api/types';
import { daysBetween } from './filters';

/** A question is answered in its own language, whatever the language of the page. */
export const languageOf = (question: string): 'ar' | 'en' =>
  /[\u0600-\u06ff]/.test(question) ? 'ar' : 'en';

/** The limits of the API. */
export const QUESTION_MIN = 2;
export const QUESTION_MAX = 500;

export type FactsView =
  /** Different units, or a single number: each on its own. */
  | { kind: 'tiles'; tiles: Fact[] }
  /** Values of one unit on one scale, and what is left beside them. */
  | { kind: 'bars'; bars: Fact[]; tiles: Fact[] }
  /** Causes that pulled a number up or down. */
  | { kind: 'swings'; swings: Fact[] }
  /** From today's value to a planned one. */
  | { kind: 'moves'; moves: Fact[] };

export function viewOf({ intent, facts }: Pick<Answer, 'intent' | 'facts'>): FactsView | null {
  const known = facts.filter((fact) => fact.value !== null);
  if (!known.length) return null;
  if (intent === 'why_change') return { kind: 'swings', swings: known };
  if (intent === 'budget') return { kind: 'moves', moves: known };
  const { unit } = known[0];
  const bars = known.filter((fact) => fact.unit === unit);
  // Totals mix money, counts and ratios: bars would compare what cannot be compared.
  if (bars.length < 2 || known.length - bars.length > 1) return { kind: 'tiles', tiles: known };
  return { kind: 'bars', bars, tiles: known.filter((fact) => fact.unit !== unit) };
}

/** The page that shows the same numbers, with the days, the model and the channel of the answer. */
export function linkOf(
  answer: Pick<Answer, 'page' | 'period' | 'model' | 'channels'>,
): string | null {
  if (!answer.page) return null;
  const { first, last } = answer.period;
  const params = new URLSearchParams({
    days: String(daysBetween(first, last)),
    model: answer.model,
  });
  if (answer.page === 'campaigns' && answer.channels.length === 1)
    params.set('channel', answer.channels[0]);
  return `/${answer.page}?${params}`;
}
