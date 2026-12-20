'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { createContext, type ReactNode, use, useCallback, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { api } from './api/client';
import type { Market } from './api/types';
import { setClock } from './clock';
import { useProblem } from './errors';
import { useMarket, wsKey } from './queries';
import { useRealtimeEvent } from './realtime';
import { useFormat } from './use-format';
import { useWorkspace } from './workspace';

interface DemoClock {
  /** Null in a real shop, whose clock is the real one. */
  market: Market | null;
  /** Skipped days are being lived through in the background. */
  moving: boolean;
  skip(days: 1 | 7): void;
  setRunning(running: boolean): void;
  busy: boolean;
}

const DemoClockContext = createContext<DemoClock | null>(null);

/** A week takes the API some seconds. If its message gets lost, the controls come back anyway. */
const GIVE_UP_MS = 180_000;

export function DemoClockProvider({ children }: { children: ReactNode }) {
  const t = useTranslations('clock');
  const { workspaceId } = useWorkspace();
  const queryClient = useQueryClient();
  const problem = useProblem();
  const format = useFormat();
  const market = useMarket().data ?? null;
  const [moving, setMoving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const arrive = useCallback(() => {
    clearTimeout(timer.current);
    setMoving(false);
  }, []);

  useRealtimeEvent((event) => {
    if (event.type !== 'demo.advanced') return;
    // Everything else is read again by the cache; the new time comes from the market itself.
    void api<Market>(`/workspaces/${workspaceId}/demo`)
      .then((next) => {
        queryClient.setQueryData(wsKey(workspaceId, 'demo', {}), next);
        setClock(next.clock);
        toast.success(t('moved', { date: format.dateYear(next.clock) }), {
          description: t('movedBody'),
        });
      })
      .catch(() => undefined)
      .finally(arrive);
  });

  const advance = useMutation({
    mutationFn: (days: 1 | 7) =>
      api<Market>(`/workspaces/${workspaceId}/demo/advance`, { method: 'POST', body: { days } }),
    onMutate: () => {
      setMoving(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(arrive, GIVE_UP_MS);
    },
    onError: (error) => {
      arrive();
      toast.error(problem(error));
    },
  });
  const run = useMutation({
    mutationFn: (running: boolean) =>
      api<Market>(`/workspaces/${workspaceId}/demo/running`, { method: 'POST', body: { running } }),
    onSuccess: (next) => queryClient.setQueryData(wsKey(workspaceId, 'demo', {}), next),
    onError: (error) => toast.error(problem(error)),
  });

  const { mutate: skip } = advance;
  const { mutate: setRunning, isPending: busy } = run;
  const value = useMemo<DemoClock>(
    () => ({ market, moving, skip, setRunning, busy }),
    [market, moving, skip, setRunning, busy],
  );
  return <DemoClockContext value={value}>{children}</DemoClockContext>;
}

export function useDemoClock(): DemoClock {
  const context = use(DemoClockContext);
  if (!context) throw new Error('useDemoClock must be used inside <DemoClockProvider>');
  return context;
}
