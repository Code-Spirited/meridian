import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { apiErrorSchema, healthSchema } from '@meridian/shared';
import { createApp } from './app.js';

const app = createApp();

describe('API foundations', () => {
  it('GET /api/v1/health answers in the shared health shape', async () => {
    const res = await request(app).get('/api/v1/health');
    // No database in this test, so the server reports itself as "degraded" (503).
    expect(res.status).toBe(503);
    expect(healthSchema.parse(res.body).database).toBe('disconnected');
  });

  it('unknown addresses return a 404 in the standard error shape', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(apiErrorSchema.parse(res.body).error.code).toBe('NOT_FOUND');
  });

  it('broken JSON returns a 400, not a crash', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(res.status).toBe(400);
    expect(apiErrorSchema.parse(res.body).error.code).toBe('BAD_REQUEST');
  });

  it('sends security headers and a request ID', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('lets payment pop-ups keep their link to the page (Razorpay bank pages stay blank otherwise)', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['cross-origin-opener-policy']).toBe('same-origin-allow-popups');
    expect(res.headers['content-security-policy']).toContain(
      "form-action 'self' https://*.razorpay.com",
    );
  });
});
