/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // During development the website runs on port 5173 and the API on port 4000.
    // This "proxy" forwards every /api request to the API, so to the browser both look
    // like ONE site. That keeps login cookies simple and avoids cross-site (CORS) rules.
    proxy: { '/api': 'http://localhost:4000', '/media': 'http://localhost:4000' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    css: false,
  },
});
