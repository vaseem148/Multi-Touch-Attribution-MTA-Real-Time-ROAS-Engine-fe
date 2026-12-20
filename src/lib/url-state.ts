'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

type Mode = 'push' | 'replace';

/**
 * Reads the query string and updates it in place. `history.pushState` / `replaceState` keep Next.js
 * in sync without a server round trip, so filters and drawers stay instant and shareable.
 */
export function useUrlState() {
  const params = useSearchParams();
  const update = useCallback((next: URLSearchParams, mode: Mode = 'replace') => {
    const query = next.toString();
    const url = `${window.location.pathname}${query ? `?${query}` : ''}`;
    if (mode === 'push') window.history.pushState(null, '', url);
    else window.history.replaceState(null, '', url);
  }, []);
  /** Sets or (with null) removes parameters, and keeps the others. */
  const patch = useCallback(
    (changes: Record<string, string | null>, mode?: Mode) => {
      const next = new URLSearchParams(window.location.search);
      for (const [key, value] of Object.entries(changes)) {
        if (value === null) next.delete(key);
        else next.set(key, value);
      }
      update(next, mode);
    },
    [update],
  );
  return { params, update, patch } as const;
}

/** The order open in the side panel lives in `?order=`: Back closes it, and it can be shared. */
export function useOrderDrawer() {
  const { params, patch } = useUrlState();
  const orderId = params.get('order');
  const open = useCallback(
    (id: number) =>
      patch(
        { order: String(id) },
        new URLSearchParams(window.location.search).has('order') ? 'replace' : 'push',
      ),
    [patch],
  );
  const close = useCallback(() => patch({ order: null }), [patch]);
  return { orderId: orderId && /^\d+$/.test(orderId) ? orderId : null, open, close };
}
