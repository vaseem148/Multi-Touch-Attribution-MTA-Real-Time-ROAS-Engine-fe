'use client';

import { useCallback } from 'react';
import { type ChannelKey, isChannel } from '@/lib/channels';
import { type Sort, SORT_KEYS, type SortKey } from '@/lib/performance';
import type { Basis, Level } from '@/lib/queries';
import { useUrlState } from '@/lib/url-state';

export type View = 'money' | 'traffic';

const DEFAULT_SORT: SortKey = 'spend';

const pick = <T extends string>(options: readonly T[], value: string | null): T =>
  options.find((option) => option === value) ?? options[0];

/**
 * How the table looks: rows, columns, order and the channel in focus. All of it is in the address,
 * so a view can be shared and Back returns to it.
 */
export function useTableState() {
  const { params, patch } = useUrlState();
  const level = pick<Level>(['channel', 'campaign'], params.get('level'));
  const view = pick<View>(['money', 'traffic'], params.get('view'));
  const basis = pick<Basis>(['order', 'touch'], params.get('basis'));
  const wanted = params.get('sort');
  const sort: Sort = {
    key: SORT_KEYS.find((key) => key === wanted) ?? DEFAULT_SORT,
    down: params.get('dir') !== 'up',
  };
  const focus = params.get('channel');
  const channel: ChannelKey | null = focus && isChannel(focus) ? focus : null;

  const setSort = useCallback(
    (next: Sort) =>
      patch({
        sort: next.key === DEFAULT_SORT ? null : next.key,
        dir: next.down ? null : 'up',
      }),
    [patch],
  );
  return {
    level,
    view,
    basis,
    sort,
    channel,
    setSort,
    setLevel: (next: Level) => patch({ level: next === 'channel' ? null : next }),
    setView: (next: View) => patch({ view: next === 'money' ? null : next }),
    setBasis: (next: Basis) => patch({ basis: next === 'order' ? null : next }),
    setChannel: (next: string | null) => patch({ channel: next }),
  };
}

export type TableState = ReturnType<typeof useTableState>;
