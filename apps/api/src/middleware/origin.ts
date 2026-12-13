import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
import { AppError } from './errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Protection against CSRF (cross-site request forgery): another website making YOUR
 * browser send a request to Meridian, with your login cookies attached.
 *
 * Two layers: cookies are SameSite=Lax (browsers don't attach them to most cross-site
 * requests), and this check: every request that changes something must come from our
 * own website. Browsers always send the `Origin` header on such requests, and a web page
 * cannot fake it.
 */
export const requireSameOrigin: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get('origin');
  const fetchSite = req.get('sec-fetch-site');
  if ((origin && origin !== env.APP_ORIGIN) || fetchSite === 'cross-site') {
    return next(
      new AppError(403, 'FORBIDDEN_ORIGIN', 'This request was blocked for your security.'),
    );
  }
  next();
};
