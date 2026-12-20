'use client';

import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api, type Query } from './api/client';
import type {
  AlertList,
  AlertRule,
  ApiKey,
  Calibration,
  ChannelRule,
  Connector,
  Curves,
  Explain,
  Experiment,
  Health,
  Journeys,
  Limit,
  Live,
  Market,
  Maturity,
  Member,
  Model,
  ModelsReport,
  Order,
  OrderPage,
  Overview,
  PastImport,
  Performance,
  Plan,
  Shop,
  TrackedEvent,
  TrackingHealth,
} from './api/types';
import { periodQuery } from './filters';
import { useFilters } from './use-filters';
import { useWorkspace } from './workspace';

/** Every workspace query starts with this prefix, so realtime events can invalidate precisely. */
export const wsKey = (workspaceId: string, ...rest: unknown[]) => ['ws', workspaceId, ...rest];

interface Options {
  query?: Query;
  enabled?: boolean;
  /** Keep the last answer on screen while another selection loads. */
  keep?: boolean;
}

function useWs<T>(name: string, path: string, { query, enabled, keep = true }: Options = {}) {
  const { workspaceId } = useWorkspace();
  return useQuery({
    queryKey: wsKey(workspaceId, name, query ?? {}),
    queryFn: ({ signal }) => api<T>(`/workspaces/${workspaceId}${path}`, { signal, query }),
    placeholderData: keep ? keepPreviousData : undefined,
    enabled,
  });
}

/** The period and model of the header, as the API wants them. */
export function useReportQuery() {
  const { period, model } = useFilters();
  return { ...periodQuery(period), model };
}

export const useOverview = () =>
  useWs<Overview>('overview', '/overview', { query: useReportQuery() });
export const useExplain = () => useWs<Explain>('explain', '/explain', { query: useReportQuery() });
export function useMaturity() {
  const { model } = useFilters();
  return useWs<Maturity>('maturity', '/maturity', { query: { model } });
}
export function useLive() {
  const { model } = useFilters();
  return useWs<Live>('live', '/live', { query: { model } });
}
/** Without a period the report covers the days for which the truth is known. */
export const useModels = (query: Query) => useWs<ModelsReport>('models', '/models', { query });
export function useJourneys() {
  const { period } = useFilters();
  return useWs<Journeys>('journeys', '/journeys', { query: periodQuery(period) });
}

export const ORDERS_PER_PAGE = 25;
export function useOrders(filters: { channel: string; search: string; page: number }) {
  const { period } = useFilters();
  return useWs<OrderPage>('orders', '/orders', {
    query: { ...periodQuery(period), ...filters, pageSize: ORDERS_PER_PAGE },
  });
}
export const useOrder = (id: string | null) =>
  useWs<Order>('order', `/orders/${id}`, { query: { id }, enabled: id !== null, keep: false });

export type Level = 'channel' | 'campaign';
export type Basis = 'order' | 'touch';
export const usePerformance = (level: Level, basis: Basis) =>
  useWs<Performance>('performance', '/performance', {
    query: { ...useReportQuery(), level, basis },
  });

/** What clicks and platforms say about every channel: the two numbers that an experiment checks. */
export const useChannelFacts = () =>
  useWs<Performance>('performance', '/performance', {
    query: { days: 28, model: 'shapley', level: 'channel', basis: 'touch' },
  });

export const useExperiments = () => useWs<Experiment[]>('experiments', '/experiments');
export const useCalibrations = () => useWs<Calibration[]>('calibrations', '/calibrations');
export function useExperiment(id: string) {
  const { workspaceId } = useWorkspace();
  return useQuery({
    queryKey: wsKey(workspaceId, 'experiment', id),
    queryFn: ({ signal }) => api<Experiment>(`/experiments/${id}`, { signal }),
  });
}

export const useCurves = (model: Model) =>
  useWs<Curves>('curves', '/budget/curves', { query: { model } });

export interface PlanRequest {
  model: Model;
  /** Spend a day to divide. Null: as much as today. */
  total: number | null;
  limits: Record<string, Limit>;
}

/** Finding the best split changes nothing on the server, so it is read like a report. */
const planQuery = (workspaceId: string, request: PlanRequest, enabled: boolean) => ({
  queryKey: wsKey(workspaceId, 'plan', request),
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    api<Plan>(`/workspaces/${workspaceId}/budget/optimize`, {
      method: 'POST',
      body: request,
      signal,
    }),
  placeholderData: keepPreviousData,
  enabled,
});

export function usePlan(request: PlanRequest, enabled = true) {
  const { workspaceId } = useWorkspace();
  return useQuery(planQuery(workspaceId, request, enabled));
}

/** The plans of several models for the same money and the same limits. */
export function usePlans(
  models: readonly Model[],
  rest: Omit<PlanRequest, 'model'>,
  enabled = true,
) {
  const { workspaceId } = useWorkspace();
  return useQueries({
    queries: models.map((model) => planQuery(workspaceId, { ...rest, model }, enabled)),
  });
}

export const useAlerts = () => useWs<AlertList>('alerts', '/alerts', { query: { limit: 50 } });
export const useAlertRules = () => useWs<AlertRule[]>('alert-rules', '/alert-rules');
export const useMembers = () => useWs<Member[]>('members', '/members');
export const useConnectors = () => useWs<Connector[]>('connectors', '/connectors');
export const useImports = () => useWs<PastImport[]>('imports', '/spend/imports');
export const useChannelRules = () => useWs<ChannelRule[]>('channel-rules', '/channel-rules');
export const useTrackingHealth = () => useWs<TrackingHealth>('tracking-health', '/tracking/health');
export function useKeys() {
  const { canEdit } = useWorkspace();
  return useWs<ApiKey[]>('keys', '/keys', { enabled: canEdit });
}
export const useEvents = (query: { type: string; status: string; before: string }) =>
  useWs<TrackedEvent[]>('events', '/events', { query: { ...query, limit: 50 } });

/** The demo market's clock. Other shops have none. */
export function useMarket() {
  const { workspace } = useWorkspace();
  return useWs<Market>('demo', '/demo', { enabled: workspace.isSimulated });
}

/** Service status. Polls while the demo data is still being written after a cold start. */
export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => api<Health>('/health', { signal }),
    refetchInterval: (query) => (query.state.data?.seed.state === 'running' ? 2_000 : false),
  });
}

export const useShop = () =>
  useQuery({ queryKey: ['shop'], queryFn: ({ signal }) => api<Shop>('/shop', { signal }) });

/** A mutation that refreshes the named workspace queries (every one of them by default). */
export function useWsMutation<TInput, TOutput>(
  mutationFn: (input: TInput) => Promise<TOutput>,
  refresh?: readonly string[],
) {
  const { workspaceId } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      const keys = refresh
        ? refresh.map((name) => wsKey(workspaceId, name))
        : [['ws', workspaceId]];
      await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    },
  });
}
