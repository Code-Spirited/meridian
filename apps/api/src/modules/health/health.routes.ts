import { Router } from 'express';
import type { Health } from '@meridian/shared';
import { isDatabaseConnected } from '../../db/connect.js';

const startedAt = Date.now();
const version = process.env.npm_package_version ?? '0.1.0';

/**
 * GET /api/v1/health
 * A tiny endpoint that answers "is the server alive, and can it reach the database?".
 * Hosting platforms call it regularly and restart the server if it stops answering.
 */
export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  const database = isDatabaseConnected() ? 'connected' : 'disconnected';
  const body: Health = {
    status: database === 'connected' ? 'ok' : 'degraded',
    version,
    uptimeSec: Math.round((Date.now() - startedAt) / 1000),
    database,
    time: new Date().toISOString(),
  };
  res.status(database === 'connected' ? 200 : 503).json(body);
});
