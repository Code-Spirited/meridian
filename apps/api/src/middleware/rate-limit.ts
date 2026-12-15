import type { Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from './errors.js';

/**
 * Rate limits: how many attempts one person may make in a time window.
 * They stop password guessing and email flooding.
 *
 * Limitation: counts are kept in this server's memory. With several servers, or after a
 * restart, counts are not shared; a shared store (Redis or MongoDB) fixes that at scale.
 */
function limiter(options: {
  windowMinutes: number;
  limit: number;
  message: string;
  key?: (req: Request) => string;
}) {
  return rateLimit({
    windowMs: options.windowMinutes * 60_000,
    limit: options.limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
    keyGenerator: (req) => {
      const ip = ipKeyGenerator(req.ip ?? 'unknown');
      return options.key ? `${ip}:${options.key(req)}` : ip;
    },
    handler: (_req, _res, next) => next(new AppError(429, 'TOO_MANY_REQUESTS', options.message)),
  });
}

const bodyEmail = (req: Request) =>
  typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

export const loginLimiter = limiter({
  windowMinutes: 15,
  limit: 10,
  key: bodyEmail,
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
});

export const signupLimiter = limiter({
  windowMinutes: 60,
  limit: 10,
  message: 'Too many accounts created from this network. Please try again later.',
});

export const emailLimiter = limiter({
  windowMinutes: 60,
  limit: 5,
  message: 'Too many emails requested. Please wait a while before trying again.',
});

export const sensitiveLimiter = limiter({
  windowMinutes: 15,
  limit: 10,
  message: 'Too many attempts. Please wait a few minutes and try again.',
});

/** Posting reviews, questions and answers: generous for people, a wall for spam scripts. */
export const postingLimiter = limiter({
  windowMinutes: 10,
  limit: 30,
  message: 'You’re posting very quickly. Please wait a few minutes and try again.',
  key: (req) => (req.user?.id as string | undefined) ?? 'visitor',
});

/** The AI tutor: a burst limit on top of the daily limit (stops scripts from draining it). */
export const tutorLimiter = limiter({
  windowMinutes: 1,
  limit: 8,
  message: 'You’re asking very quickly. Please wait a moment and try again.',
  key: (req) => (req.user?.id as string | undefined) ?? 'visitor',
});
