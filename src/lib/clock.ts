'use client';

import { useSyncExternalStore } from 'react';

// The shop's clock. In the demo it runs sixty times faster than real time and moves with every
// live.tick, so it is kept outside React state: only what shows a time renders again.
let now = 0;
const listeners = new Set<() => void>();

export const clockNow = () => now;

export function setClock(iso: string): void {
  const next = Date.parse(iso);
  if (Number.isNaN(next) || next === now) return;
  now = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The shop's current time in milliseconds. */
export const useClock = (): number => useSyncExternalStore(subscribe, clockNow, () => 0);

/** The shop's current time to the hour: for "3 days ago", which need not render every two seconds. */
export const useCalmClock = (): number =>
  useSyncExternalStore(
    subscribe,
    () => now - (now % 3_600_000) + 3_599_999,
    () => 0,
  );
