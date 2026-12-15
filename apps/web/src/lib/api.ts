import { API_PREFIX, apiErrorSchema } from '@meridian/shared';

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

  const parsed = apiErrorSchema.safeParse(body);
  const error = parsed.success
    ? new ApiRequestError(
        response.status,
        parsed.data.error.code,
        parsed.data.error.message,
        Array.isArray(parsed.data.error.details) ? (parsed.data.error.details as FieldIssue[]) : [],
      )
    : new ApiRequestError(
        response.status,
        'UNKNOWN_ERROR',
        'Something went wrong. Please try again.',
      );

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
