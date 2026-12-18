import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { User } from '../../models/user.model.js';
import { useTestDatabase } from '../../test/database.js';
import { findOrCreateGoogleUser } from './google.js';

useTestDatabase();
const app = createApp();

describe('Continue with Google', () => {
  it('sends people back to sign-in when Google is not set up on the server', async () => {
    const res = await request(app).get('/api/v1/auth/google').expect(302);
    expect(res.headers.location).toBe('/login?error=google-unavailable');
  });

  it('refuses a callback whose state does not match (protects against login CSRF)', async () => {
    const res = await request(app)
      .get('/api/v1/auth/google/callback?code=abc&state=forged')
      .expect(302);
    expect(res.headers.location).toBe('/login?error=google');
  });

  it('creates a confirmed account for a new Google user', async () => {
    const user = await findOrCreateGoogleUser({
      sub: 'g-1',
      email: 'Ravi@Example.com',
      name: 'Ravi Kumar',
    });
    expect(user.email).toBe('ravi@example.com');
    expect(user.googleId).toBe('g-1');
    expect(user.emailVerifiedAt).toBeInstanceOf(Date);
  });

  it('links Google to an existing account with the same email, and reuses it next time', async () => {
    const existing = await User.create({
      name: 'Mei',
      email: 'mei@example.com',
      passwordHash: 'x',
    });
    const first = await findOrCreateGoogleUser({
      sub: 'g-2',
      email: 'mei@example.com',
      name: 'Mei L',
    });
    expect(first.id).toBe(existing.id);
    expect(first.emailVerifiedAt).toBeInstanceOf(Date);

    const again = await findOrCreateGoogleUser({
      sub: 'g-2',
      email: 'mei@example.com',
      name: 'Mei L',
    });
    expect(again.id).toBe(existing.id);
    expect(await User.countDocuments({ email: 'mei@example.com' })).toBe(1);
  });
});
