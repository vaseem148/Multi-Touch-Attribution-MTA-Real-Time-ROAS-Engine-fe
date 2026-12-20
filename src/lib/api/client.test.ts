import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, applySession, NetworkError, onSessionChange, refreshSession } from './client';
import type { AuthSession } from './types';

const session = { accessToken: 'token', expiresIn: 900, user: { id: 'u1' } } as AuthSession;
const refused = (status: number, code: string, details = {}) =>
  Response.json({ error: { code, message: code, details } }, { status });

describe('refreshSession', () => {
  const fetchMock = vi.fn<() => Promise<Response>>();
  const seen: (AuthSession | null)[] = [];
  let unsubscribe = () => {};

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', fetchMock);
    applySession(session);
    seen.length = 0;
    const stop = onSessionChange((value) => seen.push(value));
    unsubscribe = () => void stop();
  });
  afterEach(() => {
    unsubscribe();
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  async function refresh() {
    const result = refreshSession().catch((error: unknown) => error);
    await vi.runAllTimersAsync();
    return result;
  }

  it('signs out when there is no cookie or the API refuses it', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect(await refresh()).toBeNull();
    fetchMock.mockResolvedValueOnce(refused(401, 'REFRESH_INVALID'));
    expect(await refresh()).toBeNull();
    expect(seen).toEqual([null, null]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('waits out a busy or restarting API', async () => {
    fetchMock
      .mockResolvedValueOnce(refused(429, 'RATE_LIMITED', { retryAfter: 2 }))
      .mockResolvedValueOnce(new Response('Bad gateway', { status: 502 }))
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(Response.json(session));
    expect(await refresh()).toEqual(session);
    expect(seen).toEqual([session]);
  });

  it('keeps the session when the API cannot be reached at all', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    expect(await refresh()).toBeInstanceOf(NetworkError);
    fetchMock.mockImplementation(async () => new Response('Bad gateway', { status: 502 }));
    expect(await refresh()).toBeInstanceOf(ApiError);
    expect(seen).toEqual([]);
  });
});
