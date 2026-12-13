import pino from 'pino';
import { env, isProduction } from '../config/env.js';

/**
 * The logger writes a record of what the server does (requests, errors, start-up).
 * In production it writes JSON lines that log tools can search.
 * In development it prints readable, colored lines instead.
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
  ...(isProduction || env.NODE_ENV === 'test'
    ? {}
    : {
        transport: { target: 'pino-pretty', options: { colorize: true, ignore: 'pid,hostname' } },
      }),
});
