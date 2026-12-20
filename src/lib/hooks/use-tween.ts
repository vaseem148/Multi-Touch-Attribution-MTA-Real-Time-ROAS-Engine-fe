'use client';

import { useEffect, useRef, useState } from 'react';

export const prefersCalm = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ease = (t: number) => 1 - (1 - t) ** 3;

/**
 * Moves a list of numbers to new values in a short animation, so a reader can follow where the money
 * goes. Values jump when motion is unwanted or when the list gets another length.
 */
export function useTween(target: readonly number[], ms = 520): readonly number[] {
  const [shown, setShown] = useState<readonly number[]>(target);
  const current = useRef<readonly number[]>(target);
  const key = target.join('|');

  useEffect(() => {
    const goal = key === '' ? [] : key.split('|').map(Number);
    const from = current.current;
    if (from.length === goal.length && from.every((value, index) => value === goal[index])) return;
    const jump = from.length !== goal.length || prefersCalm();
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = jump ? 1 : Math.min(1, Math.max(0, (now - start) / ms));
      const next = goal.map((value, index) =>
        t === 1 ? value : from[index] + (value - from[index]) * ease(t),
      );
      current.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [key, ms]);

  return shown.length === target.length ? shown : target;
}
