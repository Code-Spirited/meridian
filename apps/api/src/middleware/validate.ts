import type { RequestHandler } from 'express';
import type { z } from 'zod';

/**
 * Checks the request body against a shared Zod schema before the route runs.
 * Invalid input never reaches our business logic; the error handler turns the
 * ZodError into a 400 answer listing what was wrong, field by field.
 * Unknown fields are dropped (Zod objects strip them), so nobody can sneak in
 * extra fields such as `roles: ["admin"]`.
 */
export function validateBody<T extends z.ZodType>(schema: T): RequestHandler {
  return (req, _res, next) => {
    req.body = schema.parse(req.body ?? {});
    next();
  };
}
