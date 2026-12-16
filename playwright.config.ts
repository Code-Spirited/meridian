import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests: whole journeys in a real browser (ARCHITECTURE.md §16).
 *
 * They run against their OWN copy of everything, so they never touch your data:
 * - database "meridian-e2e" (wiped and re-seeded before every run),
 * - the API on port 4100 and the website on port 5174,
 * - no AI or payment keys (nothing external is ever called).
 *
 * Run them with:  npm run e2e
 */
const API_PORT = 4100;
const WEB_PORT = 5174;
export const E2E_DB = 'mongodb://127.0.0.1:27017/meridian-e2e';

const apiEnv = {
  NODE_ENV: 'test', // skips .env entirely, and the rate limits (tests sign up many people)
  API_PORT: String(API_PORT),
  MONGODB_URI: E2E_DB,
  APP_ORIGIN: `http://localhost:${WEB_PORT}`,
};

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: false, // the journeys share one database, so they run one after another
  workers: 1,
  retries: 0,
  reporter: [['list']],
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] }, grep: /@phone/ },
  ],
  webServer: [
    {
      command: 'npx tsx --use-system-ca apps/api/src/server.ts',
      url: `http://localhost:${API_PORT}/api/v1/health`,
      env: apiEnv,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npx vite apps/web --port ${WEB_PORT} --strictPort --bypass-lock`,
      url: `http://localhost:${WEB_PORT}`,
      env: { API_URL: `http://localhost:${API_PORT}` },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
