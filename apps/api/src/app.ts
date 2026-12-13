import { randomUUID } from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { API_PREFIX } from '@meridian/shared';
import { logger } from './lib/logger.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { healthRouter } from './modules/health/health.routes.js';

/**
 * Builds the Express application: the chain of "middleware" every request passes through,
 * then the routes, then the error handlers. Building it in a function (instead of starting
 * the server here) lets tests create the app without opening a network port.
 */
export function createApp() {
  const app = express();

  // Behind a hosting platform's proxy, trust its information about the real visitor IP.
  app.set('trust proxy', 1);

  // 1. Security headers (and hides the "X-Powered-By: Express" header).
  app.use(helmet());

  // 2. Request logging, with an ID per request so one request can be traced in the logs.
  app.use(
    pinoHttp({
      logger,
      genReqId: (req, res) => {
        const id = (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
        res.setHeader('X-Request-Id', id);
        return id;
      },
      autoLogging: { ignore: (req) => req.url === `${API_PREFIX}/health` },
    }),
  );

  // 3. Read JSON request bodies, with a size limit so nobody can send huge payloads.
  app.use(express.json({ limit: '100kb' }));

  // 4. Routes. Each area of the product gets its own router (more arrive in later phases).
  app.use(`${API_PREFIX}/health`, healthRouter);

  // 5. Nothing matched → 404. Any error → one standard error shape.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
