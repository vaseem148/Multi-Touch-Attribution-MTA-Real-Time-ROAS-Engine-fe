'use client';

import { useMutation } from '@tanstack/react-query';
import { RefreshCwIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Locked } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { api } from '@/lib/api/client';
import type { Training } from '@/lib/api/types';
import { useProblem } from '@/lib/errors';
import { useRealtimeEvent } from '@/lib/realtime';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';

/** If the message that training has ended gets lost, the button comes back after this time. */
const GIVE_UP_MS = 120_000;

/** Training runs in the background; `model.trained` says when it is done. */
function useTraining() {
  const t = useTranslations('attribution.training');
  const { workspaceId } = useWorkspace();
  const problem = useProblem();
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stop = useCallback(() => {
    clearTimeout(timer.current);
    setRunning(false);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  useRealtimeEvent((event) => {
    if (event.type !== 'model.trained') return;
    if (running) toast.success(t('done'), { description: t('doneBody') });
    stop();
  });
  const { mutate } = useMutation({
    mutationFn: () => api(`/workspaces/${workspaceId}/models/train`, { method: 'POST' }),
    onMutate: () => {
      setRunning(true);
      timer.current = setTimeout(stop, GIVE_UP_MS);
    },
    onError: (error) => {
      stop();
      toast.error(problem(error));
    },
  });
  return { running, train: () => mutate() };
}

export function TrainingCard({ training }: { training: Training | null }) {
  const t = useTranslations('attribution.training');
  const tc = useTranslations('common');
  const format = useFormat();
  const { workspace, canEdit } = useWorkspace();
  const { running, train } = useTraining();
  return (
    <Card className="flex flex-col">
      <CardHeader
        title={t('title')}
        note={t('note')}
        actions={
          canEdit ? (
            <Button
              variant="outline"
              size="sm"
              data-action="train"
              data-running={running}
              disabled={running}
              onClick={train}
            >
              <RefreshCwIcon className={cn(running && 'animate-spin')} aria-hidden />
              {running ? t('running') : t('again')}
            </Button>
          ) : null
        }
      />
      <CardContent className="flex flex-1 flex-col">
        {training ? (
          <dl className="divide-y text-sm">
            <Line label={t('trained')}>{format.dateTime(training.trainedAt)}</Line>
            <Line label={t('window')}>
              {tc('period', format.period({ first: training.windowFrom, last: training.windowTo }))}
            </Line>
            <Line label={t('journeys')}>
              {t('journeysValue', {
                journeys: format.number(training.journeys),
                orders: format.number(training.orders),
              })}
            </Line>
            {training.markovOrder ? (
              <Line label={t('order')}>{t('orderValue', { count: training.markovOrder })}</Line>
            ) : null}
            {training.auc === null ? null : (
              <Line label={t('auc')}>{t('aucValue', { value: format.ratio(training.auc) })}</Line>
            )}
            <Line label={t('seconds')}>
              {t('secondsValue', { count: Math.max(1, Math.round(training.seconds)) })}
            </Line>
          </dl>
        ) : (
          <p className="my-auto py-8 text-center text-sm text-muted-foreground">{t('none')}</p>
        )}
        <div className="mt-auto pt-4 text-[13px] text-muted-foreground">
          {canEdit ? (
            <p>{workspace.isSimulated ? t('autoDemo') : t('auto')}</p>
          ) : (
            <Locked>{tc('viewerOnly')}</Locked>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-wrap justify-between gap-x-6 gap-y-0.5 py-2">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="font-medium">{children}</dd>
  </div>
);
