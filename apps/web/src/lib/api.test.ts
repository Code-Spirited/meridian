import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiRequestError, onSessionExpired } from './api';

/** Builds a fake fetch answer. */
const reply = (status: number, body?: unknown) =>
  Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }));
const expired = { error: { code: 'TOKEN_EXPIRED', message: 'Your session needs refreshing.' } };

afterEach(() => vi.unstubAllGlobals());

describe('api client', () => {
  it('refreshes an expired login once, then retries the request', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => reply(401, expired)) // original request: token expired
      .mockImplementationOnce(() => reply(204)) // POST /auth/refresh succeeds
      .mockImplementationOnce(() => reply(200, { ok: true })); // retried request
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.get('/me/sessions')).resolves.toEqual({ ok: true });
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/v1/auth/refresh');
  });

  it('shares ONE refresh between requests that fail at the same moment', async () => {
    let refreshCalls = 0;
    const fetchMock = vi.fn((url: string) => {
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1;
        return reply(204);
      }
      return refreshCalls === 0 ? reply(401, expired) : reply(200, { ok: true });
    });
    vi.stubGlobal('fetch', fetchMock);

    await Promise.all([api.get('/a'), api.get('/b'), api.get('/c')]);
    expect(refreshCalls).toBe(1);
  });

  it('reports "session expired" when the refresh fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementationOnce(() => reply(401, expired))
        .mockImplementationOnce(() => reply(401, {})),
    );
    const listener = vi.fn();
    const stop = onSessionExpired(listener);

    await expect(api.get('/me/sessions')).rejects.toMatchObject({ code: 'SESSION_EXPIRED' });
    expect(listener).toHaveBeenCalledOnce();
    stop();
  });

  it('turns API errors into readable errors with field details', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        reply(400, {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Some of the information sent is not valid.',
            details: [{ path: 'email', message: 'Enter a valid email address.' }],
          },
        }),
      ),
    );
    const error = await api.post('/auth/signup', {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiRequestError);
    expect((error as ApiRequestError).fieldIssues).toEqual([
      { path: 'email', message: 'Enter a valid email address.' },
    ]);
  });

  it('explains network failures in plain words', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    );
    await expect(api.get('/anything')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
