import { API_PREFIX, apiErrorSchema } from '@meridian/shared';

/**
 * The ONE place where the frontend talks to the backend.
 * Every request goes through here, so shared behavior (sending cookies, reading errors,
 * and later: refreshing an expired login) is written once.
 */
export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_PREFIX}${path}`, {
      credentials: 'include',
      ...init,
      headers: { Accept: 'application/json', ...init.headers },
    });
  } catch {
    throw new ApiRequestError(
      0,
      'NETWORK_ERROR',
      'Could not reach Meridian. Check your connection.',
    );
  }

  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return body as T;

  const parsed = apiErrorSchema.safeParse(body);
  if (parsed.success) {
    throw new ApiRequestError(response.status, parsed.data.error.code, parsed.data.error.message);
  }
  throw new ApiRequestError(
    response.status,
    'UNKNOWN_ERROR',
    'Something went wrong. Please try again.',
  );
}
