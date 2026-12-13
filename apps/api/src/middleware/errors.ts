import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ApiError } from '@meridian/shared';
import { ZodError } from 'zod';
import { logger } from '../lib/logger.js';

/**
 * An error we create on purpose, with a status code and a message that is safe to show.
 * Example: throw new AppError(404, 'COURSE_NOT_FOUND', 'This course does not exist.')
 */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/** Runs when no route matched the address. */
export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError(404, 'NOT_FOUND', `No endpoint matches ${req.method} ${req.path}.`));
};

/**
 * The last stop for every error. It turns any error into our one standard shape.
 * Unexpected errors are logged in full on the server, but the user only sees a calm,
 * general message: detailed internals could help an attacker.
 */
export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, _next) => {
  let status = 500;
  let body: ApiError = {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on our side. Please try again.',
    },
  };

  if (err instanceof AppError) {
    status = err.status;
    body = { error: { code: err.code, message: err.message, details: err.details } };
  } else if (err instanceof ZodError) {
    status = 400;
    body = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Some of the information sent is not valid.',
        details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      },
    };
  } else if (isBodyParserError(err)) {
    status = err.status;
    body = { error: { code: 'BAD_REQUEST', message: 'The request body could not be read.' } };
  }

  if (status >= 500) {
    (req.log ?? logger).error({ err }, 'Unhandled error');
  }
  res.status(status).json(body);
};

function isBodyParserError(err: unknown): err is { status: number; type: string } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    'status' in err &&
    typeof (err as { status: unknown }).status === 'number' &&
    (err as { status: number }).status < 500
  );
}
