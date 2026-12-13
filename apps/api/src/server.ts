import { APP_NAME } from '@meridian/shared';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './db/connect.js';
import { logger } from './lib/logger.js';

/**
 * The starting point of the backend:
 *   1. connect to the database, 2. start listening for requests,
 *   3. shut down cleanly when asked to stop.
 */
async function main() {
  await connectDatabase(env.MONGODB_URI);

  const server = createApp().listen(env.PORT, () => {
    logger.info(`${APP_NAME} API listening on http://localhost:${env.PORT}`);
  });
  server.on('error', (err: NodeJS.ErrnoException) => {
    const reason =
      err.code === 'EADDRINUSE'
        ? `port ${env.PORT} is already in use by another program`
        : err.message;
    logger.fatal(`Could not start the API: ${reason}`);
    process.exit(1);
  });

  // "Graceful shutdown": finish requests in progress before exiting,
  // so no learner loses an answer half-way through a save.
  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down…`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err: unknown) => {
  logger.fatal({ err }, 'Server failed to start');
  process.exit(1);
});
