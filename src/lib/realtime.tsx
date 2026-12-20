'use client';

import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { api } from './api/client';
import { clockNow, setClock } from './clock';
import { WS_URL } from './config';
import { dayAt } from './format';

export type LiveStatus = 'offline' | 'connecting' | 'live';

/** Server events are flat objects: `{type, ...fields}`. */
export interface RealtimeEvent {
  type: string;
  [key: string]: unknown;
}

type Listener = (event: RealtimeEvent) => void;

interface RealtimeContextValue {
  status: LiveStatus;
  subscribe(listener: Listener): () => void;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  status: 'offline',
  subscribe: () => () => {},
});

/** Names of the workspace queries each event makes stale; `null` means all of them. */
export function staleAfter(event: RealtimeEvent): string[] | null {
  switch (event.type) {
    case 'live.tick':
      return ['live'];
    case 'events.processed':
      return ['live', 'orders', 'events', 'tracking-health'];
    case 'alert.created':
      return ['alerts'];
    case 'experiment.updated':
      return ['experiments', 'experiment'];
    case 'budget.applied':
      return ['curves', 'demo'];
    case 'demo.running':
      return ['demo'];
    // New credit for every order, new spend, a new day or missed messages: read everything again.
    case 'model.trained':
    case 'calibration.updated':
    case 'spend.synced':
    case 'demo.advanced':
    case 'resync':
      return null;
    default:
      return [];
  }
}

/** The demo clock sends a tick every two seconds; reading the live page that often is enough. */
const CALM_MS = 1_500;

/**
 * Turns events into cache invalidations. A name that was read again a moment ago waits for a timer,
 * so a busy shop cannot cause a storm of requests.
 */
function makeInvalidator(queryClient: QueryClient, workspaceId: string) {
  const last = new Map<string, number>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const run = (name: string) => {
    last.set(name, Date.now());
    void queryClient.invalidateQueries({ queryKey: ['ws', workspaceId, name] });
  };
  const all = () => void queryClient.invalidateQueries({ queryKey: ['ws', workspaceId] });
  return {
    on(event: RealtimeEvent) {
      const names = staleAfter(event);
      if (names === null) return all();
      for (const name of names) {
        const wait = (last.get(name) ?? 0) + CALM_MS - Date.now();
        if (wait <= 0) run(name);
        else if (!timers.has(name)) {
          timers.set(
            name,
            setTimeout(() => {
              timers.delete(name);
              run(name);
            }, wait),
          );
        }
      }
    },
    /** Reports end yesterday, so they change when the shop's day does. */
    onClock(iso: string) {
      const before = clockNow();
      setClock(iso);
      if (before && dayAt(before) !== dayAt(clockNow())) all();
    },
    stop: () => timers.forEach((timer) => clearTimeout(timer)),
  };
}

/**
 * One WebSocket per tab, subscribed to the open workspace. It authenticates with a single-use
 * ticket from REST (browsers cannot send an Authorization header on a socket), reconnects with
 * backoff, and turns server events into cache invalidations. After a reconnect everything is
 * refetched once, because events sent while the socket was down are gone.
 */
export function RealtimeProvider({
  workspaceId,
  children,
}: {
  workspaceId: string;
  children: ReactNode;
}) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<LiveStatus>('connecting');
  const listeners = useRef(new Set<Listener>());

  useEffect(() => {
    let closed = false;
    let attempt = 0;
    let connectedBefore = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let socket: WebSocket | null = null;
    const cache = makeInvalidator(queryClient, workspaceId);

    const retry = () => {
      if (closed) return;
      setStatus('offline');
      attempt += 1;
      timer = setTimeout(() => void connect(), Math.min(30_000, 1_000 * 2 ** attempt));
    };

    const connect = async () => {
      setStatus('connecting');
      try {
        const { ticket } = await api<{ ticket: string }>('/ws/ticket', { method: 'POST' });
        if (closed) return;
        socket = new WebSocket(`${WS_URL}/api/ws?ticket=${encodeURIComponent(ticket)}`);
      } catch {
        retry();
        return;
      }
      socket.onmessage = (message: MessageEvent<string>) => {
        if (closed) return;
        const event = JSON.parse(message.data) as RealtimeEvent;
        if (event.type === 'hello')
          socket?.send(JSON.stringify({ type: 'subscribe', workspaceId }));
        if (event.type === 'subscribed') {
          attempt = 0;
          setStatus('live');
          if (connectedBefore) cache.on({ type: 'resync' });
          connectedBefore = true;
        }
        if (event.type === 'live.tick') cache.onClock(String(event.clock));
        cache.on(event);
        listeners.current.forEach((listener) => listener(event));
      };
      socket.onclose = retry;
    };

    void connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      cache.stop();
      const last = socket;
      // Closing a socket that is still connecting is logged as an error, so let it open first.
      if (last?.readyState === WebSocket.CONNECTING) last.onopen = () => last.close();
      else last?.close();
    };
  }, [workspaceId, queryClient]);

  const subscribe = useCallback((listener: Listener) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  const value = useMemo(() => ({ status, subscribe }), [status, subscribe]);
  return <RealtimeContext value={value}>{children}</RealtimeContext>;
}

export const useRealtime = () => use(RealtimeContext);

/** Runs `listener` for every realtime event while the component is mounted. */
export function useRealtimeEvent(listener: Listener) {
  const { subscribe } = useRealtime();
  const latest = useRef(listener);
  useEffect(() => {
    latest.current = listener;
  });
  useEffect(() => subscribe((event) => latest.current(event)), [subscribe]);
}
