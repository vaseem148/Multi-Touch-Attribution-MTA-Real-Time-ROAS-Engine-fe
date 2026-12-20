// Browser API client. Calls same-origin /api/* (proxied to the Python API by next.config.ts),
// keeps the access token in memory only and refreshes it through the httpOnly cookie.
import type { ApiErrorBody, AuthSession } from './types';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code: string = 'ERROR',
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** fetch() itself failed: offline, DNS, the API is down. */
export class NetworkError extends Error {
  constructor() {
    super('Network unavailable');
    this.name = 'NetworkError';
  }
}

type SessionListener = (session: AuthSession | null) => void;

let accessToken: string | null = null;
let refreshing: Promise<AuthSession | null> | null = null;
const listeners = new Set<SessionListener>();

export const getAccessToken = () => accessToken;

export function onSessionChange(listener: SessionListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function applySession(session: AuthSession | null): void {
  accessToken = session?.accessToken || null;
  listeners.forEach((listener) => listener(session));
}

/**
 * Exchanges the refresh cookie for a new access token. Concurrent callers (parallel 401s,
 * React Strict Mode effects) share one request, because the API changes the cookie on every refresh
 * and treats an old one that comes back later as theft.
 *
 * Returns null when the API says there is no session. Throws when the API could not be asked
 * (offline, restarting, rate limited): that says nothing about the session, so it is kept.
 */
export function refreshSession(): Promise<AuthSession | null> {
  refreshing ??= requestRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

const REFRESH_ATTEMPTS = 4;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function requestRefresh(): Promise<AuthSession | null> {
  for (let attempt = 1; ; attempt += 1) {
    // keepalive: closing the page in the middle of this request must not lose the new cookie in its
    // answer, because the old one works for only a few more seconds.
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'same-origin',
      keepalive: true,
    }).catch(() => null);
    if (res?.ok && res.status !== 204) {
      const session = (await res.json()) as AuthSession;
      applySession(session);
      return session;
    }
    const error = res && !res.ok ? await toApiError(res) : null;
    const unanswered = !res || res.status === 429 || res.status >= 500;
    if (attempt < REFRESH_ATTEMPTS && unanswered) {
      const asked = Number(error?.details.retryAfter ?? 0) * 1000;
      await wait(Math.min(Math.max(asked, 500 * 2 ** attempt), 10_000));
    } else if (unanswered) {
      throw error ?? new NetworkError();
    } else {
      applySession(null); // 204: no cookie, a signed-out visitor. 401: the session has ended.
      return null;
    }
  }
}

/** Arrays repeat the key (`?channel=a&channel=b`), which is how FastAPI reads list parameters. */
export type Query = Record<
  string,
  string | number | boolean | undefined | null | readonly string[]
>;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
  signal?: AbortSignal;
  keepalive?: boolean;
}

async function request(path: string, options: RequestOptions = {}): Promise<Response> {
  const { method = 'GET', body, query, signal, keepalive } = options;
  const url = `/api${path}${toQueryString(query)}`;
  const isForm = body instanceof FormData;

  const send = () =>
    fetch(url, {
      method,
      signal,
      keepalive,
      credentials: 'same-origin',
      headers: {
        ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    }).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      throw new NetworkError();
    });

  let res = await send();
  // An expired access token: refresh once and replay the request.
  if (res.status === 401 && accessToken && !path.startsWith('/auth/')) {
    if (await refreshSession()) res = await send();
  }
  if (!res.ok) throw await toApiError(res);
  return res;
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const res = await request(path, options);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

/** Saves a protected file (CSV, Markdown): a plain link could not carry the access token. */
export async function download(path: string, filename: string, query?: Query): Promise<void> {
  const blob = await (await request(path, { query })).blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * The API always explains itself in JSON. A 5xx without it comes from the proxy in front of the
 * API, which was down or closed the connection: for the reader that is a server that did not answer.
 */
async function toApiError(res: Response): Promise<ApiError> {
  const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
  return new ApiError(
    res.status,
    body?.error?.message ?? res.statusText,
    body?.error?.code ?? (res.status >= 500 ? 'NETWORK' : undefined),
    body?.error?.details ?? {},
  );
}

export function toQueryString(query?: Query): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) value.forEach((item) => params.append(key, item));
    else if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}
