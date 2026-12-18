import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../app.js';
import { Course } from '../../models/course.model.js';
import { User } from '../../models/user.model.js';
import { seedStarterContent } from '../../seed/seed.js';
import { useTestDatabase } from '../../test/database.js';

useTestDatabase();
const app = createApp();
const realFetch = globalThis.fetch;
const VIDEO = 'https://www.youtube.com/watch?v=3EvjwlQ43_4';

beforeEach(async () => {
  await seedStarterContent();
});
afterEach(() => vi.unstubAllGlobals());

/** Answers YouTube's oEmbed address the way YouTube would; everything else is untouched. */
function fakeYouTube(status: number) {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string | URL, init?: RequestInit) =>
      String(url).startsWith('https://www.youtube.com/oembed')
        ? Promise.resolve(
            new Response(
              JSON.stringify({
                title: 'DNS Resolution, Step by Step',
                author_name: 'Barry Brown',
                author_url: 'https://www.youtube.com/@barrybrown',
              }),
              { status },
            ),
          )
        : realFetch(url, init),
    ),
  );
}

async function videoLesson(priceCents = 0) {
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
    .send({ title: 'Video Course', categorySlug: 'design' })
    .expect(201);
  const courseId = course.body.course.id as string;
  await Course.updateOne({ _id: courseId }, { priceCents });
  const section = await agent
    .post(`/api/v1/studio/courses/${courseId}/sections`)
    .send({ title: 'One' })
    .expect(201);
  const lesson = await agent
    .post(
      `/api/v1/studio/courses/${courseId}/sections/${section.body.course.sections[0].id}/lessons`,
    )
    .send({ title: 'Watch', type: 'video' })
    .expect(201);
  return { agent, courseId, lessonId: lesson.body.lessonId as string };
}

describe('YouTube video lessons', () => {
  it('adds a checked video with its credit details', async () => {
    fakeYouTube(200);
    const { agent, lessonId, courseId } = await videoLesson();
    const res = await agent
      .put(`/api/v1/studio/lessons/${lessonId}/youtube`)
      .send({ url: VIDEO, license: 'cc-by', durationSec: 403 })
      .expect(200);
    expect(res.body.lesson.video.youtube).toEqual({
      videoId: '3EvjwlQ43_4',
      title: 'DNS Resolution, Step by Step',
      channel: 'Barry Brown',
      channelUrl: 'https://www.youtube.com/@barrybrown',
      license: 'cc-by',
    });
    expect(res.body.lesson.durationSec).toBe(403);

    const course = await agent.get(`/api/v1/studio/courses/${courseId}`).expect(200);
    expect(course.body.course.sections[0].lessons[0].problem).toBeNull();

    await agent.delete(`/api/v1/studio/lessons/${lessonId}/youtube`).expect(200);
    const after = await agent.get(`/api/v1/studio/courses/${courseId}`).expect(200);
    expect(after.body.course.sections[0].lessons[0].problem).toBe('No video yet');
  });

  it('asks for the length when YouTube can’t tell it', async () => {
    fakeYouTube(200);
    const { agent, lessonId } = await videoLesson();
    const res = await agent
      .put(`/api/v1/studio/lessons/${lessonId}/youtube`)
      .send({ url: VIDEO, license: 'own' })
      .expect(400);
    expect(res.body.error.code).toBe('DURATION_REQUIRED');
  });

  it('refuses videos that can’t be embedded, or don’t exist', async () => {
    const { agent, lessonId } = await videoLesson();
    fakeYouTube(401);
    const blocked = await agent
      .put(`/api/v1/studio/lessons/${lessonId}/youtube`)
      .send({ url: VIDEO, license: 'own', durationSec: 60 })
      .expect(422);
    expect(blocked.body.error.code).toBe('YOUTUBE_NOT_EMBEDDABLE');
    fakeYouTube(404);
    const missing = await agent
      .put(`/api/v1/studio/lessons/${lessonId}/youtube`)
      .send({ url: VIDEO, license: 'own', durationSec: 60 })
      .expect(404);
    expect(missing.body.error.code).toBe('YOUTUBE_NOT_FOUND');
    await agent
      .put(`/api/v1/studio/lessons/${lessonId}/youtube`)
      .send({ url: 'https://vimeo.com/123', license: 'own', durationSec: 60 })
      .expect(400);
  });

  it('allows someone else’s video only in a free course', async () => {
    fakeYouTube(200);
    const { agent, lessonId, courseId } = await videoLesson(49_900);
    await agent
      .put(`/api/v1/studio/lessons/${lessonId}/youtube`)
      .send({ url: VIDEO, license: 'standard', durationSec: 60 })
      .expect(200);
    const paid = await agent.get(`/api/v1/studio/courses/${courseId}`).expect(200);
    expect(paid.body.course.sections[0].lessons[0].problem).toMatch(/own or Creative Commons/);
    expect(paid.body.course.checklist.find((c: { id: string }) => c.id === 'ready').ok).toBe(false);

    await Course.updateOne({ _id: courseId }, { priceCents: 0 });
    const free = await agent.get(`/api/v1/studio/courses/${courseId}`).expect(200);
    expect(free.body.course.sections[0].lessons[0].problem).toBeNull();
  });

  it('shows learners the YouTube video and its credit', async () => {
    fakeYouTube(200);
    const { agent, lessonId } = await videoLesson();
    await agent
      .put(`/api/v1/studio/lessons/${lessonId}/youtube`)
      .send({ url: VIDEO, license: 'cc-by', durationSec: 403 })
      .expect(200);
    const course = await Course.findOne({ title: 'Video Course' });
    // The instructor (staff) may open their own draft in the player.
    const res = await agent.get(`/api/v1/learn/${course!.slug}/lessons/${lessonId}`).expect(200);
    expect(res.body.lesson.video).toMatchObject({
      available: true,
      youtube: { videoId: '3EvjwlQ43_4', channel: 'Barry Brown', license: 'cc-by' },
    });
  });
});
