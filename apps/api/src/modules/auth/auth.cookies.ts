import type { CookieOptions, Response } from 'express';
import { API_PREFIX } from '@meridian/shared';
import { isProduction } from '../../config/env.js';

/**
 * The two login cookies.
 * - httpOnly: JavaScript in the page cannot read them, so an injected script can't steal them.
 * - secure (production): only sent over HTTPS.
 * - sameSite "lax": not sent with most requests coming from other websites (CSRF protection).
 * - The refresh cookie is only sent to /api/v1/auth, the one place that needs it,
 *   which keeps the long-lived secret out of every other request.
 */
export const ACCESS_COOKIE = 'mrd_at';
export const REFRESH_COOKIE = 'mrd_rt';
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const base: CookieOptions = { httpOnly: true, secure: isProduction, sameSite: 'lax' };
const refreshPath = `${API_PREFIX}/auth`;

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  // The access TOKEN expires after 15 minutes, but the browser keeps the COOKIE as long as the
  // session. That way an expired token is still sent, the API recognizes "expired" (not
  // "never signed in"), and the website quietly refreshes instead of showing a signed-out page.
  res.cookie(ACCESS_COOKIE, accessToken, {
    ...base,
    path: '/',
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...base,
    path: refreshPath,
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(ACCESS_COOKIE, { ...base, path: '/' });
  res.clearCookie(REFRESH_COOKIE, { ...base, path: refreshPath });
}
