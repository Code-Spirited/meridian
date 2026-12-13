import { defineConfig } from 'tsup';

// Packs the backend into one JavaScript file that plain Node.js can run in production.
// `noExternal` copies our shared package into the bundle, because it is TypeScript source.
export default defineConfig({
  entry: ['src/server.ts'],
  format: ['esm'],
  target: 'node22',
  platform: 'node',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  noExternal: ['@meridian/shared'],
});
