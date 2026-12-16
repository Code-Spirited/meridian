import sharp from 'sharp';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as S3 from '@aws-sdk/client-s3';
import type * as AppModule from '../app.js';

/**
 * Cloud storage, tested against a REAL S3-compatible server (no fakes inside the app).
 * Runs only when S3_TEST_ENDPOINT is set, for example with the free Moto server:
 *
 *   pip install "moto[server]"      then      moto_server -p 9900
 *   $env:S3_TEST_ENDPOINT = "http://127.0.0.1:9900"; npm test -w @meridian/api
 *
 * Without it, these tests are skipped (the normal check needs nothing extra).
 */
const endpoint = vi.hoisted(() => {
  const url = process.env.S3_TEST_ENDPOINT;
  if (url) {
    process.env.S3_ENDPOINT = url;
    process.env.S3_BUCKET = 'meridian-test';
    process.env.S3_ACCESS_KEY_ID = 'test-access-key';
    process.env.S3_SECRET_ACCESS_KEY = 'test-secret-access-key';
    process.env.S3_REGION = 'us-east-1';
  }
  return url;
});

const run = endpoint ? describe : describe.skip;

run('cloud storage (S3-compatible: Backblaze B2 and others)', () => {
  let app: ReturnType<typeof AppModule.createApp>;
  let s3: typeof S3;
  let client: S3.S3Client;
  const password = 'correct horse battery';

  const objects = async () =>
    (await client.send(new s3.ListObjectsV2Command({ Bucket: 'meridian-test' }))).Contents?.map(
      (o) => o.Key!,
    ) ?? [];

  beforeAll(async () => {
    s3 = await import('@aws-sdk/client-s3');
    client = new s3.S3Client({
      endpoint,
      region: 'us-east-1',
      forcePathStyle: true,
      credentials: { accessKeyId: 'test-access-key', secretAccessKey: 'test-secret-access-key' },
    });
    await client.send(new s3.CreateBucketCommand({ Bucket: 'meridian-test' })).catch(() => {});
    app = (await import('../app.js')).createApp();
  });

  beforeEach(async () => {
    const { seedStarterContent } = await import('../seed/seed.js');
    await seedStarterContent();
    for (const key of await objects()) {
      await client.send(new s3.DeleteObjectCommand({ Bucket: 'meridian-test', Key: key }));
    }
  });

  async function instructorWithVideoLesson() {
    const { User } = await import('../models/user.model.js');
    const agent = request.agent(app);
    await agent
      .post('/api/v1/auth/signup')
      .send({ name: 'Ana', email: 'ana@example.com', password })
      .expect(201);
    await User.updateOne(
      { email: 'ana@example.com' },
      { roles: ['learner', 'instructor'], emailVerifiedAt: new Date() },
    );
    const course = await agent
      .post('/api/v1/studio/courses')
      .send({ title: 'Cloud Course', categorySlug: 'design' })
      .expect(201);
    const courseId = course.body.course.id as string;
    const section = await agent
      .post(`/api/v1/studio/courses/${courseId}/sections`)
      .send({ title: 'One' })
      .expect(201);
    const sectionId = section.body.course.sections[0].id as string;
    const lesson = await agent
      .post(`/api/v1/studio/courses/${courseId}/sections/${sectionId}/lessons`)
      .send({ title: 'Watch', type: 'video' })
      .expect(201);
    return {
      agent,
      courseId,
      slug: course.body.course.slug as string,
      lessonId: lesson.body.lessonId as string,
    };
  }

  it('stores covers in the bucket and serves them from our own address', async () => {
    const { agent, courseId } = await instructorWithVideoLesson();
    const png = await sharp({
      create: { width: 640, height: 640, channels: 3, background: '#F5B21B' },
    })
      .png()
      .toBuffer();
    const res = await agent
      .post(`/api/v1/studio/courses/${courseId}/cover`)
      .attach('file', png, 'c.png')
      .expect(200);
    const url = res.body.course.coverImageUrl as string;
    expect(await objects()).toContain(`public/${url.replace('/media/', '')}`);

    const image = await request(app).get(url).expect(200);
    expect(image.headers['content-type']).toBe('image/webp');
    expect(image.headers['cache-control']).toContain('immutable');
    await request(app).get('/media/covers/missing.webp').expect(404);
  });

  it('uploads a large video in pieces, hands out a signed link, and supports ranges', async () => {
    const { agent, slug, lessonId } = await instructorWithVideoLesson();
    // 9 MB: bigger than one 8 MB upload piece, so the multipart upload really happens.
    const video = Buffer.concat([
      Buffer.from([0, 0, 0, 24]),
      Buffer.from('ftypisom'),
      Buffer.alloc(9 * 1024 * 1024, 7),
    ]);
    await agent
      .post(`/api/v1/studio/lessons/${lessonId}/video`)
      .field('durationSec', '60')
      .attach('file', video, { filename: 'v.mp4', contentType: 'video/mp4' })
      .expect(200);
    const stored = (await objects()).filter((k) => k.startsWith('private/videos/'));
    expect(stored).toHaveLength(1);

    // The instructor may watch their own draft: a redirect to a signed link…
    const redirect = await agent.get(`/api/v1/learn/${slug}/lessons/${lessonId}/video`).expect(302);
    const signed = redirect.headers.location as string;
    expect(signed).toContain(endpoint!);
    expect(signed).toContain('X-Amz-Signature');
    expect(redirect.headers['cache-control']).toContain('no-store');

    // …which the browser then reads piece by piece, straight from storage.
    const piece = await fetch(signed, { headers: { Range: 'bytes=0-99' } });
    expect(piece.status).toBe(206);
    expect((await piece.arrayBuffer()).byteLength).toBe(100);

    // A stranger gets no link at all.
    await request(app).get(`/api/v1/learn/${slug}/lessons/${lessonId}/video`).expect(404);

    // Removing the video deletes it from the bucket.
    await agent.delete(`/api/v1/studio/lessons/${lessonId}/video`).expect(200);
    expect((await objects()).filter((k) => k.startsWith('private/videos/'))).toEqual([]);
  });

  it('serves captions through our own address, with ranges passed on', async () => {
    const { agent, slug, lessonId } = await instructorWithVideoLesson();
    const vtt = Buffer.from('WEBVTT\n\n00:00.000 --> 00:02.000\nHello from the cloud\n');
    await agent
      .post(`/api/v1/studio/lessons/${lessonId}/captions`)
      .field('language', 'en')
      .field('label', 'English')
      .attach('file', vtt, 'en.vtt')
      .expect(200);
    const res = await agent.get(`/api/v1/learn/${slug}/lessons/${lessonId}/captions/0`).expect(200);
    expect(res.headers['content-type']).toContain('text/vtt');
    expect(res.text).toContain('Hello from the cloud');

    const part = await agent
      .get(`/api/v1/learn/${slug}/lessons/${lessonId}/captions/0`)
      .set('Range', 'bytes=0-5')
      .expect(206);
    expect(part.text).toBe('WEBVTT');
  });
});

// The test database is set up for the whole file (it's harmless when the tests are skipped).
const { useTestDatabase } = await import('../test/database.js');
if (endpoint) useTestDatabase();
