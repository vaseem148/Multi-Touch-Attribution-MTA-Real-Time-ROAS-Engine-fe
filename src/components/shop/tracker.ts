'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from '@/i18n/navigation';
import { store, useStored } from '@/lib/stored';
import { parseVisits, withVisit } from './ads';

// The shop's side of the Nisba snippet. It is loaded like in any real shop, only that it has to wait
// for the visitor's answer: before a yes, nothing is stored and nothing is sent.

const CONSENT = 'nisba.shop.consent';
const VISITS = 'nisba.shop.visits';
/** Where the tracker keeps the number of this browser and the visit that is open. */
const DEVICE = 'nb_d';
const SESSION = 'nb_s';

type Command = ((...call: unknown[]) => void) & { q?: unknown[][] };
declare global {
  interface Window {
    nisba?: Command;
  }
}

/** Calls the tracker, or leaves a note for it while it loads. */
function nisba(...call: unknown[]): void {
  if (!window.nisba) {
    const notes: unknown[][] = [];
    const early: Command = (...later) => void notes.push(later);
    early.q = notes;
    window.nisba = early;
  }
  window.nisba(...call);
}

function stored(name: string): string | null {
  try {
    return window.localStorage.getItem(name);
  } catch {
    return null;
  }
}

/** The number of this browser, for the checkout. There is none without consent. */
export const deviceNumber = () => (stored(CONSENT) === 'yes' ? stored(DEVICE) : null);

/** Keeps a list of what was recorded, so that the visitor can see it. */
function rememberVisit(): void {
  const before = parseVisits(stored(VISITS));
  const after = withVisit(before, stored(SESSION));
  if (after !== before) store(VISITS, JSON.stringify(after));
}

let requested = false;
function load(key: string, onFailure: () => void): void {
  if (requested) return;
  requested = true;
  const script = document.createElement('script');
  script.src = '/api/t.js';
  script.async = true;
  script.dataset.key = key;
  script.dataset.consent = 'wait';
  script.addEventListener('load', rememberVisit);
  script.addEventListener('error', () => {
    requested = false;
    script.remove();
    onFailure();
  });
  document.head.append(script);
}

let told: boolean | null = null;
let startedOnce = false;
function tellConsent(yes: boolean): void {
  if (told === yes) return;
  told = yes;
  nisba('consent', yes);
  // After the first yes the tracker records the visit itself. After a change of mind it waits.
  if (yes && startedOnce) nisba('page');
  startedOnce ||= yes;
  if (yes) rememberVisit();
  else store(VISITS, null);
}

export type Consent = 'yes' | 'no' | null;

export function useConsent(): [Consent, (choice: 'yes' | 'no') => void] {
  const value = useStored(CONSENT);
  return [value === 'yes' || value === 'no' ? value : null, (choice) => store(CONSENT, choice)];
}

export const useVisits = () => parseVisits(useStored(VISITS));

/** Loads the tracker once, passes on the answer, and reports pages that change without a reload. */
export function useTracker(key: string | undefined): { blocked: boolean } {
  const [consent] = useConsent();
  const pathname = usePathname();
  const last = useRef(pathname);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (key) load(key, () => setBlocked(true));
  }, [key]);
  useEffect(() => {
    if (consent) tellConsent(consent === 'yes');
  }, [consent]);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    nisba('page');
    rememberVisit();
  }, [pathname]);

  return { blocked };
}
