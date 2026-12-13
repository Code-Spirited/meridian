import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { sha256 } from '../../lib/crypto.js';
import { testOutbox } from '../../lib/mailer.js';
import { Session } from '../../models/session.model.js';
import { User } from '../../models/user.model.js';
import { tokenFromLastEmail, useTestDatabase } from '../../test/database.js';

useTestDatabase();
const app = createApp();
const ana = { name: 'Ana Silva', email: 'ana@example.com', password: 'correct horse battery' };

/** An "agent" is a fake browser: it keeps cookies between requests, like a real one. */
async function signedInAgent(user = ana) {
  const agent = request.agent(app);
  await agent.post('/api/v1/auth/signup').send(user).expect(201);
  return agent;
}

function cookieValue(res: request.Response, name: string): string | undefined {
  const cookies = ([] as string[]).concat(res.headers['set-cookie'] ?? []);
  return cookies
    .find((c) => c.startsWith(`${name}=`))
    ?.split(';')[0]
    ?.slice(name.length + 1);
}

describe('sign-up', () => {
  it('creates the account, signs in, and sends a confirmation email', async () => {
    const res = await request(app).post('/api/v1/auth/signup').send(ana).expect(201);

    expect(res.body.user).toMatchObject({
      name: 'Ana Silva',
      email: 'ana@example.com',
      roles: ['learner'],
    });
    expect(res.body.user.emailVerified).toBe(false);
    expect(res.body.user.passwordHash).toBeUndefined();

    const cookies = ([] as string[]).concat(res.headers['set-cookie'] ?? []);
    expect(cookies.some((c) => c.startsWith('mrd_at=') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.startsWith('mrd_rt=') && c.includes('Path=/api/v1/auth'))).toBe(
      true,
    );

    expect(testOutbox).toHaveLength(1);
    expect(testOutbox[0]?.subject).toMatch(/Confirm your email/);
  });

  it('stores only a hash of the password', async () => {
    await request(app).post('/api/v1/auth/signup').send(ana).expect(201);
    const stored = await User.findOne({ email: ana.email }).select('+passwordHash');
    expect(stored?.passwordHash).toMatch(/^\$argon2id\$/);
    expect(stored?.passwordHash).not.toContain(ana.password);
  });

  it('rejects a second account with the same email (any letter case)', async () => {
    await request(app).post('/api/v1/auth/signup').send(ana).expect(201);
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .send({ ...ana, email: 'ANA@Example.com' })
      .expect(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('explains invalid input field by field', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .send({ name: '', email: 'nope', password: 'short' })
      .expect(400);
    const fields = res.body.error.details.map((d: { path: string }) => d.path);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('ignores fields that are not allowed, such as roles', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .send({ ...ana, roles: ['admin'] })
      .expect(201);
    expect(res.body.user.roles).toEqual(['learner']);
  });
});

describe('sign-in and sign-out', () => {
  it('signs in with the right password', async () => {
    await request(app).post('/api/v1/auth/signup').send(ana);
    const agent = request.agent(app);
    await agent
      .post('/api/v1/auth/login')
      .send({ email: ana.email, password: ana.password })
      .expect(200);
    const me = await agent.get('/api/v1/auth/me').expect(200);
    expect(me.body.user.email).toBe(ana.email);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await request(app).post('/api/v1/auth/signup').send(ana);
    const wrong = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: ana.email, password: 'wrong password' });
    const unknown = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'x@example.com', password: 'whatever1' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('blocks suspended accounts', async () => {
    await request(app).post('/api/v1/auth/signup').send(ana);
    await User.updateOne({ email: ana.email }, { status: 'suspended' });
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: ana.email, password: ana.password });
    expect(res.status).toBe(403);
  });

  it('tells visitors "no user" without an error', async () => {
    const res = await request(app).get('/api/v1/auth/me').expect(200);
    expect(res.body).toEqual({ user: null });
  });

  it('signs out: the session is deleted and cookies cleared', async () => {
    const agent = await signedInAgent();
    await agent.post('/api/v1/auth/logout').expect(204);
    expect(await Session.countDocuments()).toBe(0);
    const me = await agent.get('/api/v1/auth/me').expect(200);
    expect(me.body.user).toBeNull();
  });
});

describe('session refresh (token rotation)', () => {
  it('replaces the refresh token every time it is used', async () => {
    const signup = await request(app).post('/api/v1/auth/signup').send(ana);
    const firstToken = cookieValue(signup, 'mrd_rt')!;

    const refreshed = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', `mrd_rt=${firstToken}`)
      .expect(204);
    const secondToken = cookieValue(refreshed, 'mrd_rt');
    expect(secondToken).toBeTruthy();
    expect(secondToken).not.toBe(firstToken);
  });

  it('treats an old token used again later as theft, and ends that session', async () => {
    const signup = await request(app).post('/api/v1/auth/signup').send(ana);
    const oldToken = cookieValue(signup, 'mrd_rt')!;
    await request(app).post('/api/v1/auth/refresh').set('Cookie', `mrd_rt=${oldToken}`).expect(204);

    // Pretend the rotation happened a minute ago (outside the 30-second grace period).
    await Session.updateOne(
      { previousTokenHash: sha256(oldToken) },
      { rotatedAt: new Date(Date.now() - 60_000) },
    );

    const reuse = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', `mrd_rt=${oldToken}`);
    expect(reuse.status).toBe(401);
    expect(await Session.countDocuments()).toBe(0);
  });

  it('allows two tabs to refresh at the same moment (grace period)', async () => {
    const signup = await request(app).post('/api/v1/auth/signup').send(ana);
    const token = cookieValue(signup, 'mrd_rt')!;
    await request(app).post('/api/v1/auth/refresh').set('Cookie', `mrd_rt=${token}`).expect(204);
    await request(app).post('/api/v1/auth/refresh').set('Cookie', `mrd_rt=${token}`).expect(204);
    expect(await Session.countDocuments()).toBe(1);
  });

  it('asks the browser to refresh when only the refresh cookie is present', async () => {
    const signup = await request(app).post('/api/v1/auth/signup').send(ana);
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', `mrd_rt=${cookieValue(signup, 'mrd_rt')}`)
      .expect(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });
});

describe('email confirmation', () => {
  it('confirms the email with the link, and the link works only once', async () => {
    const agent = await signedInAgent();
    const token = tokenFromLastEmail();

    const res = await agent.post('/api/v1/auth/verify-email').send({ token }).expect(200);
    expect(res.body.user.emailVerified).toBe(true);

    await agent.post('/api/v1/auth/verify-email').send({ token }).expect(400);
  });

  it('can resend the link, and only the newest link works', async () => {
    const agent = await signedInAgent();
    const firstToken = tokenFromLastEmail();
    await agent.post('/api/v1/auth/resend-verification').expect(204);
    const secondToken = tokenFromLastEmail();

    await agent.post('/api/v1/auth/verify-email').send({ token: firstToken }).expect(400);
    await agent.post('/api/v1/auth/verify-email').send({ token: secondToken }).expect(200);
  });
});

describe('password reset', () => {
  it('does not reveal whether an email is registered', async () => {
    await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'nobody@example.com' })
      .expect(204);
    expect(testOutbox).toHaveLength(0);
  });

  it('resets the password, signs out other devices, and signs in', async () => {
    const otherDevice = await signedInAgent();
    testOutbox.length = 0;

    await request(app).post('/api/v1/auth/forgot-password').send({ email: ana.email }).expect(204);
    const token = tokenFromLastEmail();

    const browser = request.agent(app);
    const res = await browser
      .post('/api/v1/auth/reset-password')
      .send({ token, password: 'a brand new passphrase' })
      .expect(200);
    expect(res.body.user.emailVerified).toBe(true);

    // The other device was signed out; the old password no longer works; the new one does.
    expect(await Session.countDocuments()).toBe(1);
    await otherDevice.post('/api/v1/auth/refresh').expect(401);
    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: ana.email, password: ana.password })
      .expect(401);
    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: ana.email, password: 'a brand new passphrase' })
      .expect(200);

    // The link works only once.
    await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token, password: 'another passphrase' })
      .expect(400);
  });
});

describe('security checks', () => {
  it('blocks requests that change data from another website (CSRF)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .set('Origin', 'https://evil.example')
      .send(ana)
      .expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN_ORIGIN');
  });

  it('accepts requests from our own website', async () => {
    await request(app)
      .post('/api/v1/auth/signup')
      .set('Origin', 'http://localhost:5173')
      .send(ana)
      .expect(201);
  });
});
