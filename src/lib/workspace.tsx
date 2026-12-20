'use client';

import { useQuery } from '@tanstack/react-query';
import { createContext, type ReactNode, use, useEffect, useMemo } from 'react';
import { ErrorState } from '@/components/states';
import { api } from './api/client';
import type { Catalog, Model, Role, Workspace } from './api/types';
import { useMe } from './auth/auth-provider';
import { setClock } from './clock';
import { store, useStored } from './stored';

interface WorkspaceContextValue {
  workspaceId: string;
  workspace: Workspace;
  role: Role;
  /** Owners and analysts run experiments and change budgets; viewers only read. */
  canEdit: boolean;
  isOwner: boolean;
  catalog: Catalog;
  models: readonly Model[];
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const STORAGE_KEY = 'nisba.workspace';

/** Switches the whole app to another shop the user belongs to. */
export const selectWorkspace = (id: string) => store(STORAGE_KEY, id);

/** Loads what every page needs (the shop and the channel catalog) before rendering any of them. */
export function WorkspaceProvider({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback: ReactNode;
}) {
  const me = useMe();
  const stored = useStored(STORAGE_KEY);
  const memberships = me.data?.workspaces;
  const id = (memberships?.find((m) => m.workspaceId === stored) ?? memberships?.[0])?.workspaceId;

  const workspace = useQuery({
    queryKey: ['ws', id, 'workspace'],
    queryFn: () => api<Workspace>(`/workspaces/${id}`),
    enabled: Boolean(id),
  });
  const catalog = useQuery({
    queryKey: ['catalog'],
    queryFn: () => api<Catalog>('/catalog'),
    staleTime: Infinity,
  });

  const clockAt = workspace.data?.clockAt;
  useEffect(() => {
    if (clockAt) setClock(clockAt);
  }, [clockAt]);

  const value = useMemo<WorkspaceContextValue | null>(() => {
    if (!id || !workspace.data || !catalog.data) return null;
    const role = workspace.data.role;
    return {
      workspaceId: id,
      workspace: workspace.data,
      role,
      canEdit: role !== 'viewer',
      isOwner: role === 'owner',
      catalog: catalog.data,
      models: catalog.data.models as Model[],
    };
  }, [id, workspace.data, catalog.data]);

  const failed = [me, workspace, catalog].filter((query) => query.isError);
  if (!value && failed.length) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <ErrorState
          error={failed[0].error}
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      </div>
    );
  }
  if (!value) return <>{fallback}</>;
  return <WorkspaceContext value={value}>{children}</WorkspaceContext>;
}

export function useWorkspace(): WorkspaceContextValue {
  const context = use(WorkspaceContext);
  if (!context) throw new Error('useWorkspace must be used inside <WorkspaceProvider>');
  return context;
}

/** Null on the public pages (landing, demo shop), which belong to no workspace. */
export const useOptionalWorkspace = () => use(WorkspaceContext);
