import { fileURLToPath } from 'node:url';

/**
 * The project's root folder (where .env and storage/ live), found from this file's location.
 *
 * Careful: during development this file is src/config/paths.ts, but after `npm run build`
 * all code is bundled into dist/server.js, which sits one folder higher. Counting "../" from
 * the wrong place points OUTSIDE the project. So we check which one is running.
 */
const runningBuilt = /[\\/]dist[\\/]/.test(fileURLToPath(import.meta.url));

export const PROJECT_ROOT = fileURLToPath(
  new URL(runningBuilt ? '../../../' : '../../../../', import.meta.url),
);
