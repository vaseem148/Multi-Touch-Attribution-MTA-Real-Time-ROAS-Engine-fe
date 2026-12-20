'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { type Filters, resolveFilters, withFilters } from './filters';
import { readStored, store, useStored } from './stored';
import { useUrlState } from './url-state';
import { useWorkspace } from './workspace';

const STORAGE_KEY = 'nisba.filters';

export function useFilters(): Filters & { set(change: Partial<Filters>): void } {
  const { workspace } = useWorkspace();
  const { params, update } = useUrlState();
  const remembered = useStored(STORAGE_KEY);
  const query = params.toString();
  const { defaultModel } = workspace;
  const filters = useMemo(
    () => resolveFilters(new URLSearchParams(query), remembered, defaultModel),
    [query, remembered, defaultModel],
  );
  const set = useCallback(
    (change: Partial<Filters>) => {
      // Starts from the address and not from the last render, so that two quick changes both count.
      const url = new URLSearchParams(window.location.search);
      const next = { ...resolveFilters(url, readStored(STORAGE_KEY), defaultModel), ...change };
      store(STORAGE_KEY, withFilters(new URLSearchParams(), next, null).toString());
      update(withFilters(url, next, defaultModel));
    },
    [update, defaultModel],
  );
  return { ...filters, set };
}

/** Writes the filters in use into the address of the page, so that it can be copied and shared. */
export function useFiltersInUrl(active: boolean) {
  const { workspace } = useWorkspace();
  const { params, update } = useUrlState();
  const { period, model } = useFilters();
  const query = params.toString();
  useEffect(() => {
    if (!active) return;
    const next = withFilters(new URLSearchParams(query), { period, model }, workspace.defaultModel);
    if (next.toString() !== query) update(next);
  }, [active, query, period, model, workspace.defaultModel, update]);
}
