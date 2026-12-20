'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { api, applySession, onSessionChange, refreshSession } from '../api/client';
import type { AuthSession, Me, User } from '../api/types';

type AuthState =
  | { status: 'loading'; user: null }
  /** The API did not answer, so we do not know yet whether there is a session. */
  | { status: 'unreachable'; user: null }
  | { status: 'anonymous'; user: null }
  | { status: 'authenticated'; user: User };

interface AuthContextValue {
  state: AuthState;
  login(email: string, password: string): Promise<User>;
  startSession(session: AuthSession): User;
  logout(destination: string): Promise<void>;
  retry(): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Refresh a minute before the 15-minute access token expires. */
const REFRESH_MARGIN_SECONDS = 60;
const RETRY_SECONDS = 15;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ status: 'loading', user: null });
  const [expiresIn, setExpiresIn] = useState<number | null>(null);

  const restore = useCallback(() => {
    refreshSession().catch(() => {
      setState((now) => (now.user ? now : { status: 'unreachable', user: null }));
    });
  }, []);

  useEffect(() => {
    const unsubscribe = onSessionChange((session) => {
      setState(
        session
          ? { status: 'authenticated', user: session.user }
          : { status: 'anonymous', user: null },
      );
      setExpiresIn(session?.expiresIn ?? null);
    });
    restore();
    return unsubscribe;
  }, [restore]);

  useEffect(() => {
    if (expiresIn === null) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const renewIn = (seconds: number) => {
      if (stopped) return;
      timer = setTimeout(() => {
        refreshSession().catch(() => renewIn(RETRY_SECONDS));
      }, seconds * 1000);
    };
    renewIn(Math.max(expiresIn - REFRESH_MARGIN_SECONDS, 10));
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [expiresIn, state.user?.id]);

  const startSession = useCallback(
    (session: AuthSession) => {
      queryClient.clear();
      applySession(session);
      return session.user;
    },
    [queryClient],
  );

  const login = useCallback(
    async (email: string, password: string) =>
      startSession(
        await api<AuthSession>('/auth/login', { method: 'POST', body: { email, password } }),
      ),
    [startSession],
  );

  // Leaves with a full page load: nothing of the session stays in memory, and the page guard
  // gets no chance to send the visitor to the login page first.
  const logout = useCallback(async (destination: string) => {
    await api('/auth/logout', { method: 'POST' });
    window.location.assign(destination);
  }, []);

  const retry = useCallback(() => {
    setState({ status: 'loading', user: null });
    restore();
  }, [restore]);

  const value = useMemo(
    () => ({ state, login, startSession, logout, retry }),
    [state, login, startSession, logout, retry],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const context = use(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  const { state, ...actions } = context;
  return { ...state, ...actions };
}

/** Profile and workspace memberships (with roles) of the signed-in user. */
export function useMe() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['me', user?.id],
    queryFn: () => api<Me>('/auth/me'),
    enabled: Boolean(user),
    staleTime: 5 * 60_000,
  });
}
