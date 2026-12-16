import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// A tiny budget for this file: 1 MB.
vi.hoisted(() => {
  process.env.STORAGE_BUDGET_MB = '1';
});

const { createApp } = await import('../app.js');
const { StoredFile } = await import('../models/stored-file.model.js');
const { User } = await import('../models/user.model.js');
const { seedStarterContent } = await import('../seed/seed.js');
const { useTestDatabase } = await import('../test/database.js');
const { storageUsedBytes } = await import('./storage.js');

useTestDatabase();
const app = createApp();

beforeEach(async () => {
  await seedStarterContent();
});

/** A fake MP4 of the given size (the file check only reads its first bytes). */
const mp4 = (bytes: number) =>
  Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(bytes - 12)]);

async function videoLesson() {
  const agent = request.agent(app);
  await agent
    .post('/api/v1/auth/signup')
    .send({ name: 'Ana', email: 'ana@example.com', password: 'correct horse battery' })
    .expect(201);
  await User.updateOne(
    { email: 'ana@example.com' },
    { roles: ['learner', 'instructor'], emailVerifiedAt: new Date() },
  );
  const course = await agent
    .post('/api/v1/studio/courses')
    .send({ title: 'Budget Course', categorySlug: 'design' })
    .expect(201);
  const courseId = course.body.course.id as string;
  const section = await agent
    .post(`/api/v1/studio/courses/${courseId}/sections`)
    .send({ title: 'One' })
    .expect(201);
  const add = async () =>
    (
      await agent
        .post(
          `/api/v1/studio/courses/${courseId}/sections/${section.body.course.sections[0].id}/lessons`,
        )
        .send({ title: 'Watch', type: 'video' })
        .expect(201)
    ).body.lessonId as string;
  return { agent, add };
}

describe('the storage budget', () => {
  it('records every stored file and refuses uploads that would go over the budget', async () => {
    const { agent, add } = await videoLesson();
    const first = await add();
    await agent
      .post(`/api/v1/studio/lessons/${first}/video`)
      .field('durationSec', '30')
      .attach('file', mp4(700 * 1024), { filename: 'a.mp4', contentType: 'video/mp4' })
      .expect(200);
    expect(await storageUsedBytes()).toBe(700 * 1024);
    expect(await StoredFile.countDocuments()).toBe(1);

    // 700 KB + 500 KB is over the 1 MB budget: refused, with a clear reason.
    const second = await add();
    const refused = await agent
      .post(`/api/v1/studio/lessons/${second}/video`)
      .field('durationSec', '30')
      .attach('file', mp4(500 * 1024), { filename: 'b.mp4', contentType: 'video/mp4' })
      .expect(507);
    expect(refused.body.error.code).toBe('STORAGE_FULL');
    expect(await storageUsedBytes()).toBe(700 * 1024);

    // Deleting the first video frees its space, and the second one now fits.
    await agent.delete(`/api/v1/studio/lessons/${first}/video`).expect(200);
    expect(await storageUsedBytes()).toBe(0);
    await agent
      .post(`/api/v1/studio/lessons/${second}/video`)
      .field('durationSec', '30')
      .attach('file', mp4(500 * 1024), { filename: 'b.mp4', contentType: 'video/mp4' })
      .expect(200);

    // Clean up only our own file: other test files share the test storage folder and run
    // at the same time, so deleting the whole folder here broke their uploads.
    await agent.delete(`/api/v1/studio/lessons/${second}/video`).expect(200);
    expect(await storageUsedBytes()).toBe(0);
  });

  it('shows admins how much storage is used', async () => {
    const admin = request.agent(app);
    await admin
      .post('/api/v1/auth/signup')
      .send({ name: 'Ada', email: 'ada@example.com', password: 'correct horse battery' })
      .expect(201);
    await User.updateOne({ email: 'ada@example.com' }, { roles: ['learner', 'admin'] });
    const res = await admin.get('/api/v1/admin/overview').expect(200);
    expect(res.body.overview.storage).toEqual({ usedBytes: 0, budgetBytes: 1024 * 1024 });
  });
});
