import { randomBytes } from 'node:crypto';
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

/** Treats an empty setting (`KEY=` in .env) as "not set". */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

/** A text setting where an empty value means "use the default". */
const withDefault = (value: string) =>
  z.preprocess((v) => (v === '' ? undefined : v), z.string().default(value));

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
  /**
   * Secret used to sign login tokens. Anyone who knows it could create valid logins,
   * so it must be long, random and private. Required in production.
   */
  JWT_ACCESS_SECRET: optional(z.string().min(32)),
  /** Email server address, e.g. smtp://user:pass@smtp.example.com:587. Empty = print emails to the log. */
  SMTP_URL: optional(z.string().startsWith('smtp')),
  /** Razorpay key id (public part, starts with rzp_test_ while developing). Empty = payments off. */
  RAZORPAY_KEY_ID: optional(z.string().regex(/^rzp_(test|live)_/)),
  /** Razorpay key secret (private): signs and checks payments. */
  RAZORPAY_KEY_SECRET: optional(z.string().min(10)),
  /** Optional: secret for Razorpay webhooks (needs a public address, so mainly in production). */
  RAZORPAY_WEBHOOK_SECRET: optional(z.string().min(6)),
  /** AI tutor: Google Gemini key (tried first). Empty = Gemini not used. */
  GEMINI_API_KEY: optional(z.string().min(20)),
  /** AI tutor: Groq key (the backup). With neither key, the tutor is switched off. */
  GROQ_API_KEY: optional(z.string().min(20)),
  /** Which models to use. Settings, so a retired model can be replaced without code changes. */
  GEMINI_MODEL: withDefault('gemini-3.1-flash-lite'),
  GROQ_MODEL: withDefault('openai/gpt-oss-120b'),
  MAIL_FROM: z.string().default('Meridian <no-reply@meridian.local>'),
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

if (parsed.data.NODE_ENV === 'production' && !parsed.data.JWT_ACCESS_SECRET) {
  console.error('❌ JWT_ACCESS_SECRET is required in production.');
  process.exit(1);
}

// Safety net: a LIVE payment key outside production could take real money during testing.
if (parsed.data.NODE_ENV !== 'production' && /^rzp_live_/.test(parsed.data.RAZORPAY_KEY_ID ?? '')) {
  console.error(
    '❌ A live Razorpay key is only allowed in production. Use a test key (rzp_test_…).',
  );
  process.exit(1);
}

export const env = {
  ...parsed.data,
  // In development and tests a random secret is fine: it only means access tokens
  // stop working after a restart, and the refresh token quietly issues new ones.
  JWT_ACCESS_SECRET: parsed.data.JWT_ACCESS_SECRET ?? randomBytes(48).toString('base64url'),
};
export const isProduction = env.NODE_ENV === 'production';
/** Payments work when both Razorpay keys are present. */
export const paymentsEnabled = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
export const tutorEnabled = Boolean(env.GEMINI_API_KEY || env.GROQ_API_KEY);
