'use client';

import { useEffect, useState } from 'react';

/**
 * The ids that were not in the list a moment ago, for things that should light up once. What is
 * there on the first render is not news.
 */
export function useFresh(ids: readonly number[], ms = 3_000): ReadonlySet<number> {
  const [known, setKnown] = useState<ReadonlySet<number>>(() => new Set(ids));
  const key = ids.join(',');
  useEffect(() => {
    const timer = setTimeout(() => setKnown(new Set(key.split(',').map(Number))), ms);
    return () => clearTimeout(timer);
  }, [key, ms]);
  return new Set(ids.filter((id) => !known.has(id)));
}
