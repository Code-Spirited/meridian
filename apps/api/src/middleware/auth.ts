import type { RequestHandler } from 'express';
import type { Role } from '@meridian/shared';
import { verifyAccessToken } from '../lib/jwt.js';
import { Session } from '../models/session.model.js';
import { User } from '../models/user.model.js';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '../modules/auth/auth.cookies.js';
import { AppError } from './errors.js';

/**
 * Reads the access-token cookie and, if it is valid, loads the user into `req.user`.
 * It never rejects a request by itself; `requireAuth` and `requireRole` do that.
 *
 * Why also check the database on every request (two fast lookups by id)?
 * So that a suspended account, a changed role, or a device that was signed out takes
 * effect immediately, not only when the 15-minute token expires.
 */
export const authenticate: RequestHandler = async (req, res, next) => {
  const token = req.cookies?.[ACCESS_COOKIE] as string | undefined;
  if (!token) return next();

  const result = await verifyAccessToken(token);
  if (!result.ok) {
    res.locals.accessTokenProblem = result.reason;
    return next();
  }

  const [user, sessionExists] = await Promise.all([
    User.findById(result.claims.sub),
    Session.exists({ _id: result.claims.sid }),
  ]);
  if (user && user.status === 'active' && sessionExists) {
    req.user = user;
    req.sessionId = result.claims.sid;
  } else {
    // A valid token for a session that was ended (or an account that was suspended).
    res.locals.accessTokenProblem = 'revoked';
  }
  next();
};

/** Only signed-in users may continue. */
export const requireAuth: RequestHandler = (req, res, next) => {
  if (req.user) return next();
  // The browser sent a login cookie that is no longer accepted, or has a refresh cookie:
  // it should try to refresh. If the session really ended, that refresh fails and the
  // website signs the person out.
  const canRefresh = Boolean(req.cookies?.[REFRESH_COOKIE]);
  if (canRefresh || res.locals.accessTokenProblem) {
    return next(new AppError(401, 'TOKEN_EXPIRED', 'Your session needs refreshing.'));
  }
  next(new AppError(401, 'UNAUTHENTICATED', 'Please sign in to continue.'));
};

/** Only users with at least one of these roles may continue. */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError(401, 'UNAUTHENTICATED', 'Please sign in to continue.'));
    const has = req.user.roles.some((role) => roles.includes(role as Role));
    if (!has) return next(new AppError(403, 'FORBIDDEN', 'You don’t have access to this.'));
    next();
  };
}

/**
 * For pages anyone may see, where signed-in people get more (e.g. a free preview lesson for
 * visitors, the full lesson for enrolled learners). If the browser sent a login that has
 * expired, ask it to refresh first, so a learner is never mistaken for a visitor.
 */
export const optionalAuth: RequestHandler = (req, res, next) => {
  if (!req.user && res.locals.accessTokenProblem) {
    return next(new AppError(401, 'TOKEN_EXPIRED', 'Your session needs refreshing.'));
  }
  next();
};
