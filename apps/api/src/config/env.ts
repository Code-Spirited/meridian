import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

/**
 * Configuration ("environment variables").
 *
 * Settings such as the database address come from OUTSIDE the code, so the same code
 * can run on your computer, in tests and in production with different settings.
 * Locally they are read from the `.env` file in the project root (never committed to Git).
 *
 * Every setting is checked here at start-up. If something is missing or wrong, the server
 * stops immediately with a clear message, instead of failing in a confusing way later.
 */
const rootEnvFile = fileURLToPath(new URL('../../../../.env', import.meta.url));
if (process.env.NODE_ENV !== 'test' && existsSync(rootEnvFile)) {
  process.loadEnvFile(rootEnvFile);
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  /**
   * API_PORT wins over PORT. Hosting platforms set PORT for us in production, but during
   * development other tools may set PORT for the website, so the API uses its own name.
   */
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z.string().startsWith('mongodb').default('mongodb://127.0.0.1:27017/meridian'),
  /** Where the website is served from. Used for security checks and links in emails. */
  APP_ORIGIN: z.url().default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

const parsed = envSchema.safeParse({
  ...process.env,
  PORT: process.env.API_PORT ?? process.env.PORT,
});
if (!parsed.success) {
  console.error('❌ Invalid configuration:\n' + z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
