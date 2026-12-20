// The channels of the API's catalog: a fixed colour and a two-letter code for each. Coloured ones are
// marketing a shop pays for or sends itself; grey ones came on their own. Names live in the messages.
import type { ChannelKind } from './api/types';

interface ChannelStyle {
  code: string;
  slot: string;
  kind: ChannelKind;
}

export const CHANNELS = {
  meta_prospecting: { code: 'MP', slot: 'mp', kind: 'paid' },
  meta_retargeting: { code: 'MR', slot: 'mr', kind: 'paid' },
  google_brand: { code: 'GB', slot: 'gb', kind: 'paid' },
  google_generic: { code: 'GG', slot: 'gg', kind: 'paid' },
  tiktok: { code: 'TT', slot: 'tt', kind: 'paid' },
  snapchat: { code: 'SC', slot: 'sc', kind: 'paid' },
  influencers: { code: 'IN', slot: 'in', kind: 'paid' },
  email: { code: 'EM', slot: 'em', kind: 'owned' },
  whatsapp: { code: 'WA', slot: 'wa', kind: 'owned' },
  organic_search: { code: 'OS', slot: 'os', kind: 'earned' },
  ai_assistants: { code: 'AI', slot: 'ai', kind: 'earned' },
  organic_social: { code: 'SO', slot: 'so', kind: 'earned' },
  referral: { code: 'RF', slot: 'rf', kind: 'earned' },
  other_paid: { code: 'OP', slot: 'op', kind: 'paid' },
  direct: { code: 'DI', slot: 'di', kind: 'direct' },
  unattributed: { code: 'NJ', slot: 'no', kind: 'none' },
  /** Sales that no ad is needed for: what is left over after experiments corrected the credit. */
  baseline: { code: 'BL', slot: 'no', kind: 'none' },
} as const satisfies Record<string, ChannelStyle>;

export type ChannelKey = keyof typeof CHANNELS;

export const isChannel = (key: string): key is ChannelKey => Object.hasOwn(CHANNELS, key);

/** The channels whose credit is graded against the truth: everything the shop pays for or sends. */
export const MARKETING: readonly ChannelKey[] = [
  'meta_prospecting',
  'meta_retargeting',
  'google_brand',
  'google_generic',
  'tiktok',
  'snapchat',
  'influencers',
  'email',
  'whatsapp',
];
/** Paid media: channels with a budget, and the only ones an experiment can pause. */
export const PAID_MEDIA = MARKETING.slice(0, 7);

const ORDER = Object.keys(CHANNELS);
/** Catalog order, so a channel keeps its place in every list that is not ranked. */
export const byCatalog = (a: string, b: string) => {
  const at = (key: string) => (isChannel(key) ? ORDER.indexOf(key) : ORDER.length);
  return at(a) - at(b);
};

const style = (key: string): ChannelStyle =>
  isChannel(key)
    ? CHANNELS[key]
    : { code: key.slice(0, 2).toUpperCase(), slot: 'no', kind: 'none' };

export const channelCode = (key: string) => style(key).code;
export const channelKind = (key: string) => style(key).kind;
export const channelColor = (key: string) => `var(--ch-${style(key).slot})`;
/** Text colour on a fill of the channel colour; null when the code is drawn as an outline. */
export const channelInk = (key: string) =>
  style(key).kind === 'none' ? null : `var(--ch-${style(key).slot}-ink)`;
