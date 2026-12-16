import { API_PREFIX } from '@meridian/shared';

/**
 * The ONE place where the website talks to the API (ARCHITECTURE.md §12.1).
 *
 * Shared behavior, written once:
 * - sends cookies with every request (that is how the API knows who you are);
 * - sends and reads JSON;
 * - turns every error into an ApiRequestError with a human message;
 * - when the 15-minute login token has expired, quietly refreshes it and retries once.
 */
export interface FieldIssue {
  path: string;
  message: string;
}

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fieldIssues: FieldIssue[] = [],
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

// ─── "Session expired" notifications ─────────────────────────────────────────
type Listener = () => void;
const sessionExpiredListeners = new Set<Listener>();
/** Lets the app react (e.g. forget the user) when the login can no longer be refreshed. */
export function onSessionExpired(listener: Listener): () => void {
  sessionExpiredListeners.add(listener);
  return () => sessionExpiredListeners.delete(listener);
}

// ─── Refresh, shared by all requests ────────────────────────────────────────
/**
 * If five requests fail at once because the token expired, they must not start five
 * refreshes (each would replace the token the others are using). They all wait for ONE.
 */
let refreshInFlight: Promise<boolean> | null = null;
export function refreshSession(): Promise<boolean> {
  refreshInFlight ??= fetch(`${API_PREFIX}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

/** Turns an error answer from the API into an ApiRequestError with a human message. */
/**
 * Reads the API's error shape `{ error: { code, message, details? } }` with a small hand-written
 * check rather than zod: this file loads on every page, and zod (82 KB) is only needed by forms.
 */
function toApiError(status: number, body: unknown): ApiRequestError {
  const error = (
    body as { error?: { code?: unknown; message?: unknown; details?: unknown } } | null
  )?.error;
  if (error && typeof error.code === 'string' && typeof error.message === 'string') {
    return new ApiRequestError(
      status,
      error.code,
      error.message,
      Array.isArray(error.details) ? (error.details as FieldIssue[]) : [],
    );
  }
  return new ApiRequestError(status, 'UNKNOWN_ERROR', 'Something went wrong. Please try again.');
}

// ─── The request function ────────────────────────────────────────────────────
interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** Any value: sent as JSON. */
  json?: unknown;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
  canRetry = true,
): Promise<T> {
  const { json, headers, ...init } = options;
  let response: Response;
  try {
    response = await fetch(`${API_PREFIX}${path}`, {
      credentials: 'include',
      ...init,
      headers: {
        Accept: 'application/json',
        // Lets the server count learning days in the learner's own calendar (streaks).
        'X-Time-Zone': Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch {
    throw new ApiRequestError(
      0,
      'NETWORK_ERROR',
      'Could not reach Meridian. Check your connection and try again.',
    );
  }

  if (response.status === 204) return undefined as T;
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return body as T;

  const error = toApiError(response.status, body);

  if (error.code === 'TOKEN_EXPIRED') {
    if (canRetry && (await refreshSession())) return apiRequest<T>(path, options, false);
    sessionExpiredListeners.forEach((listener) => listener());
    throw new ApiRequestError(
      401,
      'SESSION_EXPIRED',
      'Your session has ended. Please sign in again.',
    );
  }
  // The API says nobody is signed in. Maybe the login cookie was lost: try one quiet refresh
  // before concluding the person is signed out.
  if (error.code === 'UNAUTHENTICATED') {
    if (canRetry && (await refreshSession())) return apiRequest<T>(path, options, false);
    sessionExpiredListeners.forEach((listener) => listener());
  }
  throw error;
}

export const api = {
  get: <T>(path: string) => apiRequest<T>(path),
  post: <T>(path: string, json?: unknown) => apiRequest<T>(path, { method: 'POST', json }),
  put: <T>(path: string, json?: unknown) => apiRequest<T>(path, { method: 'PUT', json }),
  patch: <T>(path: string, json?: unknown) => apiRequest<T>(path, { method: 'PATCH', json }),
  delete: <T>(path: string, json?: unknown) => apiRequest<T>(path, { method: 'DELETE', json }),
};

/**
 * For answers that arrive piece by piece (the AI tutor). Same cookies, errors and token
 * refresh as `apiRequest`, but it returns the open response so the caller can read it as it
 * streams in. `signal` lets the caller stop it ("Stop" button, or leaving the page).
 */
export async function apiStream(
  path: string,
  json: unknown,
  signal: AbortSignal,
  canRetry = true,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${API_PREFIX}${path}`, {
      method: 'POST',
      credentials: 'include',
      signal,
      headers: {
        Accept: 'application/x-ndjson, application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(json),
    });
  } catch (err) {
    if (signal.aborted) throw err;
    throw new ApiRequestError(
      0,
      'NETWORK_ERROR',
      'Could not reach Meridian. Check your connection and try again.',
    );
  }
  if (response.ok) return response;
  const error = toApiError(response.status, await response.json().catch(() => null));
  if ((error.code === 'TOKEN_EXPIRED' || error.code === 'UNAUTHENTICATED') && canRetry) {
    if (await refreshSession()) return apiStream(path, json, signal, false);
  }
  throw error;
}
