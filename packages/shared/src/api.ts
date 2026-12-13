import { z } from 'zod';

/**
 * The single shape of every error the API returns:
 *   { "error": { "code": "NOT_FOUND", "message": "…" } }
 * `code` is for programs (the frontend decides what to do),
 * `message` is for people (shown in the interface).
 */
export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

/** Answer of GET /api/v1/health: is the server up, and can it reach the database? */
export const healthSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  version: z.string(),
  uptimeSec: z.number(),
  database: z.enum(['connected', 'disconnected']),
  time: z.string(),
});
export type Health = z.infer<typeof healthSchema>;
