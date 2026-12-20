'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useChannelName } from '@/components/channel';
import { useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api/client';
import type { Experiment } from '@/lib/api/types';
import { wsKey } from '@/lib/queries';
import { useWorkspace } from '@/lib/workspace';

/** Everything that can be done with a test. Each promise rejects with the reason of the server. */
export function useExperimentActions(test: Experiment) {
  const t = useTranslations('experiments.detail');
  const { workspaceId } = useWorkspace();
  const queryClient = useQueryClient();
  const router = useRouter();
  const channel = useChannelName()(test.channel);

  const refresh = (...names: string[]) =>
    Promise.all(
      names.map((name) =>
        queryClient.invalidateQueries({ queryKey: wsKey(workspaceId, name).filter(Boolean) }),
      ),
    );
  const send = async (verb: 'start' | 'stop' | 'analyze' | 'calibrate') => {
    const next = await api<Experiment>(`/experiments/${test.id}/${verb}`, { method: 'POST' });
    queryClient.setQueryData(wsKey(workspaceId, 'experiment', test.id), next);
  };

  return {
    start: async () => {
      await send('start');
      toast.success(t('start.done'));
      await refresh('experiment', 'experiments');
    },
    stop: async () => {
      await send('stop');
      toast.success(t('stop.done'));
      await refresh('experiment', 'experiments');
    },
    read: async () => {
      await send('analyze');
      toast.success(t('read.done'));
      await refresh('experiment', 'experiments');
    },
    /** New credit changes every report, so all of them are read again. */
    use: async () => {
      await send('calibrate');
      toast.success(t('apply.done', { channel }));
      await queryClient.invalidateQueries({ queryKey: ['ws', workspaceId] });
    },
    stopUsing: async () => {
      await api(`/workspaces/${workspaceId}/calibrations/${test.channel}`, { method: 'DELETE' });
      toast.success(t('apply.stopped', { channel }));
      await queryClient.invalidateQueries({ queryKey: ['ws', workspaceId] });
    },
    remove: async () => {
      await api(`/experiments/${test.id}`, { method: 'DELETE' });
      toast.success(t('remove.done'));
      router.push('/experiments');
      await refresh('experiments');
    },
  };
}
