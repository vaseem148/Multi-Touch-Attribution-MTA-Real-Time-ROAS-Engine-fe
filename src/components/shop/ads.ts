// The ads through which a visitor can arrive. The links are those of real campaigns of the demo
// market, so a visit lands in the same reports as everybody else's.

export interface Ad {
  key: 'tiktok' | 'instagram' | 'search' | 'shopping' | 'newsletter';
  channel: string;
  query: string;
  /** What the ad shows. */
  product: string;
}

export const ADS: readonly Ad[] = [
  {
    key: 'tiktok',
    channel: 'tiktok',
    query: 'utm_source=tiktok&utm_medium=paid_social&utm_campaign=tt_spark',
    product: 'bakhoor-set',
  },
  {
    key: 'instagram',
    channel: 'meta_prospecting',
    query: 'utm_source=instagram&utm_medium=paid_social&utm_campaign=mp_broad',
    product: 'rose-mist',
  },
  {
    key: 'shopping',
    channel: 'google_generic',
    query: 'utm_source=google&utm_medium=cpc&utm_campaign=gg_shopping',
    product: 'oud-candle',
  },
  {
    key: 'newsletter',
    channel: 'email',
    query: 'utm_source=newsletter&utm_medium=email&utm_campaign=em_weekly',
    product: 'sea-salt-scrub',
  },
  {
    key: 'search',
    channel: 'google_brand',
    query: 'utm_source=google&utm_medium=cpc&utm_campaign=gb_en',
    product: 'majlis-diffuser',
  },
];

/** The ad behind the query string of a visit, if it was one of ours. */
export function adOf(search: string): Ad | undefined {
  const campaign = new URLSearchParams(search).get('utm_campaign');
  return campaign ? ADS.find((ad) => ad.query.endsWith(`utm_campaign=${campaign}`)) : undefined;
}

/** The channel a visit counts for, as far as the shop can tell. Null for links it does not know. */
export function channelOf(search: string): string | null {
  const ad = adOf(search);
  if (ad) return ad.channel;
  return /[?&](utm_|gclid|gbraid|wbraid|ttclid|sccid|fbclid|msclkid)/i.test(search)
    ? null
    : 'direct';
}

export interface Visit {
  id: string;
  at: number;
  search: string;
}

const MAX_VISITS = 12;

const isVisit = (value: unknown): value is Visit => {
  const visit = value as Partial<Visit> | null;
  return (
    typeof visit?.id === 'string' &&
    typeof visit.at === 'number' &&
    typeof visit.search === 'string'
  );
};

function readJson(text: string | null): unknown {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
}

/** The visits this browser remembers. Damaged storage counts as none. */
export function parseVisits(text: string | null): Visit[] {
  const value = readJson(text);
  return Array.isArray(value) ? value.filter(isVisit) : [];
}

/**
 * Adds the visit that the tracker has open (`nb_s` in the browser's storage) when it is a new one.
 * Returns the same list when nothing changed.
 */
export function withVisit(visits: Visit[], session: string | null): Visit[] {
  const open = readJson(session);
  if (!isVisit(open) || visits.some((visit) => visit.id === open.id)) return visits;
  return [...visits, { id: open.id, at: open.at, search: open.search }].slice(-MAX_VISITS);
}
