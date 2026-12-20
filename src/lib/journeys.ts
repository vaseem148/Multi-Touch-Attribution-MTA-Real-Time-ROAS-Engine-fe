// Reading the journeys report: how long people take, who opens a journey and who closes it.
import type { Journeys, RoleCounts } from './api/types';

type Bucket = Journeys['visits'][number];

const ordersIn = (buckets: readonly Bucket[]) =>
  buckets.reduce((sum, bucket) => sum + bucket.orders, 0);

/** The share of orders in the buckets that fit, 0 to 1. Null without orders. */
export function shareWhere(
  buckets: readonly Bucket[],
  fits: (key: string) => boolean,
): number | null {
  const all = ordersIn(buckets);
  return all ? ordersIn(buckets.filter((bucket) => fits(bucket.key))) / all : null;
}

export const isSeveral = (key: string) => Number.parseInt(key, 10) > 1;
/** "7-14", "14-21" and "21+" begin after a week or later. */
export const isAfterWeek = (key: string) => Number.parseInt(key, 10) >= 7;

export interface RoleRow extends RoleCounts {
  /** Openings among openings and closings: 1 always opens, 0 always closes. */
  lean: number;
}

/** Channels that took part in longer journeys, from the clearest opener to the clearest closer. */
export function rolesOf(roles: readonly RoleCounts[]): RoleRow[] {
  return roles
    .filter((role) => role.first + role.last > 0)
    .map((role) => ({ ...role, lean: role.first / (role.first + role.last) }))
    .sort((a, b) => b.lean - a.lean || b.first - a.first);
}

/** A channel with enough journeys to say something about: the one that opens most one-sidedly. */
export function clearestOpener(rows: readonly RoleRow[], least = 30): RoleRow | null {
  return rows.find((row) => row.first + row.last >= least && row.lean > 0.5) ?? null;
}
