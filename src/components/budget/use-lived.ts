'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api/client';
import type { Plan, Simulation } from '@/lib/api/types';
import { livedKey, planSpend } from '@/lib/plans';
import { useWorkspace } from '@/lib/workspace';

/**
 * Plans that were lived through in the simulated market, kept while the page is open. A result
 * belongs to its exact budgets and to the day it started on, so a changed plan has none yet.
 */
export function useLived(day: string) {
  const { workspaceId } = useWorkspace();
  const [results, setResults] = useState<Readonly<Record<string, Simulation>>>({});
  const [progress, setProgress] = useState<number | null>(null);
  const resultOf = (plan: Plan): Simulation | undefined => results[livedKey(plan, day)];

  const run = async (plan: Plan) => {
    const simulation = await api<Simulation>(`/workspaces/${workspaceId}/budget/simulate`, {
      method: 'POST',
      body: { spend: planSpend(plan) },
    });
    setResults((before) => ({ ...before, [livedKey(plan, day)]: simulation }));
  };
  const one = useMutation({ mutationFn: run });
  /** One after the other: the server lives through one market at a time. */
  const all = useMutation({
    mutationFn: async (plans: readonly Plan[]) => {
      setProgress(0);
      for (const [index, plan] of plans.entries()) {
        if (!resultOf(plan)) await run(plan);
        setProgress(index + 1);
      }
    },
    onSettled: () => setProgress(null),
  });
  return { resultOf, one, all, progress } as const;
}
