import { describe, expect, it } from 'vitest';
import { apiErrorSchema, healthSchema } from './api.js';

describe('shared API schemas', () => {
  it('accepts a well-formed error', () => {
    const parsed = apiErrorSchema.safeParse({ error: { code: 'NOT_FOUND', message: 'Not found' } });
    expect(parsed.success).toBe(true);
  });

  it('rejects a health answer with an unknown status', () => {
    const parsed = healthSchema.safeParse({
      status: 'great',
      version: '0.1.0',
      uptimeSec: 1,
      database: 'connected',
      time: new Date().toISOString(),
    });
    expect(parsed.success).toBe(false);
  });
});
