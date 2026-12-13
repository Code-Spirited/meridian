import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { Session } from '../../models/session.model.js';
import { User } from '../../models/user.model.js';
import { useTestDatabase } from '../../test/database.js';

useTestDatabase();
const app = createApp();
const ana = { name: 'Ana Silva', email: 'ana@example.com', password: 'correct horse battery' };

async function signIn() {
  const agent = request.agent(app);
  await agent
    .post('/api/v1/auth/login')
    .send({ email: ana.email, password: ana.password })
    .expect(200);
  return agent;
}

async function signUp() {
  const agent = request.agent(app);
  await agent.post('/api/v1/auth/signup').send(ana).expect(201);
  return agent;
}

describe('my account', () => {
  it('requires sign-in', async () => {
    const res = await request(app).get('/api/v1/me/sessions').expect(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('updates the profile', async () => {
    const agent = await signUp();
    const res = await agent
      .patch('/api/v1/me')
      .send({ name: 'Ana S.', headline: 'Product designer', bio: 'I like learning.' })
      .expect(200);
    expect(res.body.user).toMatchObject({
      name: 'Ana S.',
      headline: 'Product designer',
      bio: 'I like learning.',
    });
  });

  it('lists signed-in devices and marks the current one', async () => {
    const first = await signUp();
    await signIn();
    const res = await first.get('/api/v1/me/sessions').expect(200);
    expect(res.body.sessions).toHaveLength(2);
    expect(res.body.sessions.filter((s: { current: boolean }) => s.current)).toHaveLength(1);
  });

  it('signs out another device, but cannot touch other people’s sessions', async () => {
    const ana1 = await signUp();
    await signIn();
    const bob = request.agent(app);
    await bob.post('/api/v1/auth/signup').send({ ...ana, email: 'bob@example.com', name: 'Bob' });

    const bobSession = await Session.findOne({
      userId: (await User.findOne({ email: 'bob@example.com' }))!._id,
    });
    await ana1.delete(`/api/v1/me/sessions/${bobSession!.id}`).expect(404);

    const { body } = await ana1.get('/api/v1/me/sessions');
    const other = body.sessions.find((s: { current: boolean }) => !s.current);
    await ana1.delete(`/api/v1/me/sessions/${other.id}`).expect(204);
    expect(
      await Session.countDocuments({ userId: (await User.findOne({ email: ana.email }))!._id }),
    ).toBe(1);
  });

  it('a device that was signed out loses access immediately', async () => {
    const laptop = await signUp();
    const phone = await signIn();
    await phone.get('/api/v1/me/sessions').expect(200);

    const { body } = await laptop.get('/api/v1/me/sessions');
    const phoneSession = body.sessions.find((s: { current: boolean }) => !s.current);
    await laptop.delete(`/api/v1/me/sessions/${phoneSession.id}`).expect(204);

    // The phone's 15-minute access token has not expired, but its session is gone.
    const res = await phone.get('/api/v1/me/sessions').expect(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED'); // its refresh then fails → signed out
    await phone.post('/api/v1/auth/refresh').expect(401);
  });

  it('changes the password and signs out other devices only', async () => {
    const current = await signUp();
    const other = await signIn();

    const wrong = await current
      .patch('/api/v1/me/password')
      .send({ currentPassword: 'not my password', newPassword: 'new passphrase 123' })
      .expect(400);
    expect(wrong.body.error.code).toBe('WRONG_PASSWORD');

    await current
      .patch('/api/v1/me/password')
      .send({ currentPassword: ana.password, newPassword: 'new passphrase 123' })
      .expect(204);

    await current.get('/api/v1/me/sessions').expect(200);
    await other.post('/api/v1/auth/refresh').expect(401);
  });

  it('deletes the account after password confirmation', async () => {
    const agent = await signUp();
    await agent.delete('/api/v1/me').send({ password: 'wrong password' }).expect(400);
    await agent.delete('/api/v1/me').send({ password: ana.password }).expect(204);
    expect(await User.countDocuments()).toBe(0);
    expect(await Session.countDocuments()).toBe(0);
  });
});
