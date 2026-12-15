import { rm } from 'node:fs/promises';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { resolveKey, STORAGE_ROOT } from '../../lib/storage.js';
import { Course } from '../../models/course.model.js';
import { User } from '../../models/user.model.js';
import { seedStarterContent } from '../../seed/seed.js';
import { useTestDatabase } from '../../test/database.js';

useTestDatabase();
const app = createApp();
const password = 'correct horse battery';

// Tiny test files. An MP4 starts with a box whose bytes 4–8 read "ftyp" (its "magic number").
const fakeMp4 = Buffer.concat([
  Buffer.from([0, 0, 0, 24]),
  Buffer.from('ftypisom'),
  Buffer.alloc(64),
]);
const notAVideo = Buffer.from('MZ this is pretending to be a video');
const vtt = Buffer.from('WEBVTT\n\n00:00.000 --> 00:02.000\nHello\n');

beforeEach(async () => {
  await seedStarterContent();
});
afterAll(async () => {
  await rm(STORAGE_ROOT, { recursive: true, force: true }); // remove test uploads
});

async function account(email: string, roles: string[] = ['learner']) {
  const agent = request.agent(app);
  await agent
    .post('/api/v1/auth/signup')
    .send({ name: email.split('@')[0], email, password })
    .expect(201);
  await User.updateOne({ email }, { roles, emailVerifiedAt: new Date() });
  return agent;
}

const goodQuiz = {
  passPercent: 70,
  questions: [
    {
      prompt: 'What is 2 + 2?',
      kind: 'single',
      options: ['3', '4'],
      correctOptionIndexes: [1],
      explanation: 'Basic sums.',
    },
  ],
};

/** Builds a complete, submittable course and returns its id and lesson ids. */
async function buildCourse(agent: request.Agent) {
  const created = await agent
    .post('/api/v1/studio/courses')
    .send({ title: 'Writing Clear Emails', categorySlug: 'communication' })
    .expect(201);
  const courseId = created.body.course.id as string;
  await agent
    .put(`/api/v1/studio/courses/${courseId}`)
    .send({
      title: 'Writing Clear Emails',
      subtitle: 'Say what you mean in fewer words',
      description: 'A practical course. '.repeat(10),
      categorySlug: 'communication',
      level: 'beginner',
      priceCents: 0,
      tags: ['writing'],
      outcomes: ['Write clear subject lines', 'Structure an email'],
      requirements: [],
      audience: [],
    })
    .expect(200);
  const withSection = await agent
    .post(`/api/v1/studio/courses/${courseId}/sections`)
    .send({ title: 'Basics' })
    .expect(201);
  const sectionId = withSection.body.course.sections[0].id as string;
  const lessonIds: string[] = [];
  for (const [title, type] of [
    ['Why clarity matters', 'article'],
    ['Subject lines', 'article'],
    ['Check yourself', 'quiz'],
  ] as const) {
    const res = await agent
      .post(`/api/v1/studio/courses/${courseId}/sections/${sectionId}/lessons`)
      .send({ title, type })
      .expect(201);
    lessonIds.push(res.body.lessonId);
  }
  await agent
    .patch(`/api/v1/studio/lessons/${lessonIds[0]}`)
    .send({ articleBody: 'Clear writing is kind. '.repeat(50), isPreview: true })
    .expect(200);
  await agent
    .patch(`/api/v1/studio/lessons/${lessonIds[1]}`)
    .send({ articleBody: 'Lead with the point. '.repeat(50) })
    .expect(200);
  await agent.patch(`/api/v1/studio/lessons/${lessonIds[2]}`).send({ quiz: goodQuiz }).expect(200);
  return { courseId, sectionId, lessonIds };
}

describe('becoming an instructor', () => {
  it('requires a confirmed email', async () => {
    const agent = request.agent(app);
    await agent
      .post('/api/v1/auth/signup')
      .send({ name: 'Ana', email: 'ana@example.com', password });
    const res = await agent.post('/api/v1/me/become-instructor').expect(400);
    expect(res.body.error.code).toBe('EMAIL_NOT_VERIFIED');

    await User.updateOne({ email: 'ana@example.com' }, { emailVerifiedAt: new Date() });
    const ok = await agent.post('/api/v1/me/become-instructor').expect(200);
    expect(ok.body.user.roles).toContain('instructor');
  });

  it('keeps learners out of the Studio', async () => {
    const learner = await account('lea@example.com');
    await learner.get('/api/v1/studio/courses').expect(403);
  });
});

describe('building a course', () => {
  it('creates a private draft that only its instructor can open', async () => {
    const ana = await account('ana@example.com', ['learner', 'instructor']);
    const { courseId } = await buildCourse(ana);
    const course = await Course.findById(courseId);
    expect(course!.status).toBe('draft');
    expect(course!.slug).toBe('writing-clear-emails');

    // Not public…
    await request(app).get(`/api/v1/courses/${course!.slug}`).expect(404);
    await request(app).get(`/api/v1/learn/${course!.slug}`).expect(404);
    // …but its instructor can preview it in the player.
    const outline = await ana.get(`/api/v1/learn/${course!.slug}`).expect(200);
    expect(outline.body).toMatchObject({ isStaff: true, status: 'draft' });

    // Another instructor sees nothing.
    const bob = await account('bob@example.com', ['learner', 'instructor']);
    await bob.get(`/api/v1/studio/courses/${courseId}`).expect(404);
    await bob.get(`/api/v1/learn/${course!.slug}`).expect(404);
  });

  it('calculates lesson lengths and course totals', async () => {
    const ana = await account('ana@example.com', ['learner', 'instructor']);
    const { courseId } = await buildCourse(ana);
    const res = await ana.get(`/api/v1/studio/courses/${courseId}`).expect(200);
    expect(res.body.course.lessonCount).toBe(3);
    expect(
      res.body.course.sections[0].lessons.every(
        (l: { problem: string | null }) => l.problem === null,
      ),
    ).toBe(true);
    expect(res.body.course.totalDurationSec).toBeGreaterThan(45);
  });

  it('validates quiz questions', async () => {
    const ana = await account('ana@example.com', ['learner', 'instructor']);
    const { lessonIds } = await buildCourse(ana);
    const twoCorrect = {
      passPercent: 70,
      questions: [{ ...goodQuiz.questions[0], correctOptionIndexes: [0, 1] }],
    };
    await ana
      .patch(`/api/v1/studio/lessons/${lessonIds[2]}`)
      .send({ quiz: twoCorrect })
      .expect(400);
    const saved = await ana.get(`/api/v1/studio/lessons/${lessonIds[2]}`).expect(200);
    expect(saved.body.lesson.quiz.questions[0].correctOptionIndexes).toEqual([1]);
  });

  it('moves lessons, crossing into the next section at the edge', async () => {
    const ana = await account('ana@example.com', ['learner', 'instructor']);
    const { courseId, lessonIds } = await buildCourse(ana);
    await ana.post(`/api/v1/studio/courses/${courseId}/sections`).send({ title: 'More' });
    const moved = await ana
      .post(`/api/v1/studio/lessons/${lessonIds[2]}/move`)
      .send({ direction: 'down' })
      .expect(200);
    expect(moved.body.course.sections[0].lessons).toHaveLength(2);
    expect(moved.body.course.sections[1].lessons[0].id).toBe(lessonIds[2]);
  });
});

describe('uploads', () => {
  it('accepts real videos and captions, and rejects disguised files', async () => {
    const ana = await account('ana@example.com', ['learner', 'instructor']);
    const { courseId, sectionId } = await buildCourse(ana);
    const video = await ana
      .post(`/api/v1/studio/courses/${courseId}/sections/${sectionId}/lessons`)
      .send({ title: 'Watch me', type: 'video' })
      .expect(201);
    const path = `/api/v1/studio/lessons/${video.body.lessonId}`;

    const fake = await ana
      .post(`${path}/video`)
      .field('durationSec', '120')
      .attach('file', notAVideo, { filename: 'clip.mp4', contentType: 'video/mp4' })
      .expect(415);
    expect(fake.body.error.code).toBe('UNSUPPORTED_FILE');

    const ok = await ana
      .post(`${path}/video`)
      .field('durationSec', '120')
      .attach('file', fakeMp4, { filename: 'clip.mp4', contentType: 'video/mp4' })
      .expect(200);
    expect(ok.body.lesson).toMatchObject({ durationSec: 120, video: { uploaded: true } });

    await ana
      .post(`${path}/captions`)
      .field('language', 'en')
      .field('label', 'English')
      .attach('file', Buffer.from('not captions'), 'en.vtt')
      .expect(415);
    const captions = await ana
      .post(`${path}/captions`)
      .field('language', 'en')
      .field('label', 'English')
      .attach('file', vtt, 'en.vtt')
      .expect(200);
    expect(captions.body.lesson.video.captions).toEqual([{ language: 'en', label: 'English' }]);
  });

  it('turns cover images into a 16:9 WebP served publicly', async () => {
    const ana = await account('ana@example.com', ['learner', 'instructor']);
    const { courseId } = await buildCourse(ana);
    const png = await sharp({
      create: { width: 800, height: 800, channels: 3, background: '#F5B21B' },
    })
      .png()
      .toBuffer();
    const res = await ana
      .post(`/api/v1/studio/courses/${courseId}/cover`)
      .attach('file', png, 'cover.png')
      .expect(200);
    const url = res.body.course.coverImageUrl as string;
    expect(url).toMatch(/^\/media\/covers\/.+\.webp$/);

    const image = await request(app).get(url).expect(200);
    expect(image.headers['content-type']).toBe('image/webp');
    const meta = await sharp(image.body as Buffer).metadata();
    expect([meta.width, meta.height]).toEqual([1280, 720]);
  });

  it('refuses storage paths that try to escape the storage folder', () => {
    expect(() => resolveKey('public', '../../.env')).toThrow();
  });
});

describe('review and publishing', () => {
  it('checks the course before it can be submitted', async () => {
    const ana = await account('ana@example.com', ['learner', 'instructor']);
    const created = await ana
      .post('/api/v1/studio/courses')
      .send({ title: 'Empty course', categorySlug: 'business' });
    const res = await ana
      .post(`/api/v1/studio/courses/${created.body.course.id}/submit`)
      .expect(400);
    expect(res.body.error.code).toBe('NOT_READY');
  });

  it('goes from draft to review to published, and then anyone can take it', async () => {
    const ana = await account('ana@example.com', ['learner', 'instructor']);
    const { courseId, lessonIds } = await buildCourse(ana);
    await ana.post(`/api/v1/studio/courses/${courseId}/submit`).expect(200);

    const learner = await account('lea@example.com');
    await learner.get('/api/v1/admin/reviews').expect(403);

    const admin = await account('admin@example.com', ['learner', 'admin']);
    const queue = await admin.get('/api/v1/admin/reviews').expect(200);
    expect(queue.body.courses.map((c: { id: string }) => c.id)).toEqual([courseId]);

    // The admin can open every lesson to check it, before publication.
    const lesson = await admin
      .get(`/api/v1/learn/writing-clear-emails/lessons/${lessonIds[1]}`)
      .expect(200);
    expect(lesson.body.access).toBe('staff');

    await admin
      .post(`/api/v1/admin/courses/${courseId}/reject`)
      .send({ note: 'short' })
      .expect(400);
    await admin.post(`/api/v1/admin/courses/${courseId}/approve`).expect(204);

    await request(app).get('/api/v1/courses/writing-clear-emails').expect(200);
    await learner.post('/api/v1/courses/writing-clear-emails/enroll').expect(201);

    // Published courses can't be deleted (learners depend on them).
    const del = await ana.delete(`/api/v1/studio/courses/${courseId}`).expect(400);
    expect(del.body.error.code).toBe('COURSE_HAS_LEARNERS');
  });

  it('returns rejected courses to the instructor with the note', async () => {
    const ana = await account('ana@example.com', ['learner', 'instructor']);
    const { courseId } = await buildCourse(ana);
    await ana.post(`/api/v1/studio/courses/${courseId}/submit`).expect(200);
    const admin = await account('admin@example.com', ['learner', 'admin']);
    await admin
      .post(`/api/v1/admin/courses/${courseId}/reject`)
      .send({ note: 'Please add an example to lesson 2.' })
      .expect(204);
    const mine = await ana.get('/api/v1/studio/courses').expect(200);
    expect(mine.body.courses[0]).toMatchObject({
      status: 'rejected',
      reviewNote: 'Please add an example to lesson 2.',
    });
    // …and it can be fixed and submitted again.
    await ana.post(`/api/v1/studio/courses/${courseId}/submit`).expect(200);
  });

  it('lets instructors delete a draft that was never published', async () => {
    const ana = await account('ana@example.com', ['learner', 'instructor']);
    const { courseId } = await buildCourse(ana);
    await ana.delete(`/api/v1/studio/courses/${courseId}`).expect(204);
    expect(await Course.exists({ _id: courseId })).toBeNull();
  });
});

describe('watching videos', () => {
  it('streams in pieces to people with access only', async () => {
    const ana = await account('ana@example.com', ['learner', 'instructor']);
    const { courseId, sectionId } = await buildCourse(ana);
    const video = await ana
      .post(`/api/v1/studio/courses/${courseId}/sections/${sectionId}/lessons`)
      .send({ title: 'Watch me', type: 'video' });
    const lessonId = video.body.lessonId as string;
    await ana
      .post(`/api/v1/studio/lessons/${lessonId}/video`)
      .field('durationSec', '60')
      .attach('file', fakeMp4, { filename: 'clip.mp4', contentType: 'video/mp4' })
      .expect(200);
    await ana.post(`/api/v1/studio/courses/${courseId}/submit`).expect(200);
    const admin = await account('admin@example.com', ['learner', 'admin']);
    await admin.post(`/api/v1/admin/courses/${courseId}/approve`).expect(204);

    const url = `/api/v1/learn/writing-clear-emails/lessons/${lessonId}/video`;
    await request(app).get(url).expect(403); // visitors: not a preview lesson

    const learner = await account('lea@example.com');
    await learner.post('/api/v1/courses/writing-clear-emails/enroll').expect(201);
    const piece = await learner.get(url).set('Range', 'bytes=0-9').expect(206);
    expect(piece.headers['content-range']).toBe(`bytes 0-9/${fakeMp4.length}`);

    await learner
      .put(`/api/v1/learn/writing-clear-emails/lessons/${lessonId}/position`)
      .send({ positionSec: 42 })
      .expect(204);
    const lesson = await learner
      .get(`/api/v1/learn/writing-clear-emails/lessons/${lessonId}`)
      .expect(200);
    expect(lesson.body.positionSec).toBe(42);
  });
});

describe('profile photos', () => {
  it('uploads and removes a profile photo', async () => {
    const ana = await account('ana@example.com');
    const jpg = await sharp({
      create: { width: 600, height: 400, channels: 3, background: '#1F5F4A' },
    })
      .jpeg()
      .toBuffer();
    const res = await ana.post('/api/v1/me/avatar').attach('file', jpg, 'me.jpg').expect(200);
    expect(res.body.user.avatarUrl).toMatch(/^\/media\/avatars\/.+\.webp$/);
    const removed = await ana.delete('/api/v1/me/avatar').expect(200);
    expect(removed.body.user.avatarUrl).toBeNull();
  });
});
