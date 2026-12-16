import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { CERTIFICATE_CODE_PATTERN } from '@meridian/shared';
import { createApp } from '../../app.js';
import { Certificate } from '../../models/certificate.model.js';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { Lesson } from '../../models/lesson.model.js';
import { User } from '../../models/user.model.js';
import { seedStarterContent } from '../../seed/seed.js';
import { useTestDatabase } from '../../test/database.js';
import { newCertificateCode } from './certificates.service.js';

useTestDatabase();
const app = createApp();
const SLUG = 'how-the-web-works';
const PASSWORD = 'correct horse battery';

beforeEach(async () => {
  await seedStarterContent();
});

async function learner(name = 'Ana Silva', email = 'ana@example.com') {
  const agent = request.agent(app);
  await agent.post('/api/v1/auth/signup').send({ name, email, password: PASSWORD }).expect(201);
  await agent.post(`/api/v1/courses/${SLUG}/enroll`).expect(201);
  return agent;
}

/** Completes every article and passes every quiz, in order, as a learner would. */
async function finishCourse(agent: ReturnType<typeof request.agent>) {
  const course = await Course.findOne({ slug: SLUG }).lean();
  const ids = course!.sections.flatMap((s) => s.lessonIds.map((id) => id.toString()));
  const lessons = await Lesson.find({ courseId: course!._id })
    .select('+quiz.questions.correctOptionIds')
    .lean();
  const byId = new Map(lessons.map((l) => [l._id.toString(), l]));
  let last: request.Response | undefined;
  for (const id of ids) {
    const lesson = byId.get(id)!;
    last =
      lesson.type === 'quiz'
        ? await agent
            .post(`/api/v1/learn/${SLUG}/lessons/${id}/quiz-attempts`)
            .send({
              answers: lesson.quiz!.questions.map((q) => ({
                questionId: q._id.toString(),
                optionIds: q.correctOptionIds.map((o) => o.toString()),
              })),
            })
            .expect(200)
        : await agent.post(`/api/v1/learn/${SLUG}/lessons/${id}/complete`).expect(200);
  }
  return last!;
}

describe('certificates', () => {
  it('makes readable, unambiguous codes', () => {
    for (let i = 0; i < 200; i++) expect(newCertificateCode()).toMatch(CERTIFICATE_CODE_PATTERN);
  });

  it('is issued exactly when the course is completed, once', async () => {
    const agent = await learner();
    expect((await agent.get('/api/v1/me/certificates').expect(200)).body.certificates).toEqual([]);

    const last = await finishCourse(agent);
    expect(last.body.courseJustCompleted).toBe(true);
    const code = last.body.certificateCode as string;
    expect(code).toMatch(CERTIFICATE_CODE_PATTERN);

    // Finishing again (e.g. retaking the last quiz) returns the same certificate.
    const again = await finishCourse(agent);
    expect(again.body.certificateCode).toBe(code);
    expect(await Certificate.countDocuments()).toBe(1);

    const mine = await agent.get('/api/v1/me/certificates').expect(200);
    expect(mine.body.certificates[0]).toMatchObject({
      code,
      learnerName: 'Ana Silva',
      courseTitle: 'How the Web Works',
      revokedAt: null,
    });
  });

  it('can be checked publicly by code, showing nothing private', async () => {
    const agent = await learner();
    const code = (await finishCourse(agent)).body.certificateCode as string;

    const res = await request(app).get(`/api/v1/certificates/${code.toLowerCase()}`).expect(200);
    expect(res.body.certificate).toMatchObject({ code, learnerName: 'Ana Silva' });
    expect(JSON.stringify(res.body)).not.toContain('ana@example.com');
    expect(JSON.stringify(res.body)).not.toContain('userId');

    await request(app).get('/api/v1/certificates/MRD-2222-2222').expect(404);
    await request(app).get('/api/v1/certificates/not-a-code').expect(404);
  });

  it('downloads as a real PDF', async () => {
    const agent = await learner();
    const code = (await finishCourse(agent)).body.certificateCode as string;
    const res = await request(app)
      .get(`/api/v1/certificates/${code}/pdf`)
      .buffer(true)
      .parse((r, done) => {
        const chunks: Buffer[] = [];
        r.on('data', (c: Buffer) => chunks.push(c));
        r.on('end', () => done(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['content-disposition']).toContain(`meridian-certificate-${code}.pdf`);
    expect((res.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('keeps the names from the day it was earned', async () => {
    const agent = await learner();
    const code = (await finishCourse(agent)).body.certificateCode as string;
    await Course.updateOne({ slug: SLUG }, { title: 'The Web, Renamed' });
    await User.updateOne({ email: 'ana@example.com' }, { name: 'Ana S.' });
    const res = await request(app).get(`/api/v1/certificates/${code}`).expect(200);
    expect(res.body.certificate).toMatchObject({
      learnerName: 'Ana Silva',
      courseTitle: 'How the Web Works',
    });
  });

  it('issues missing certificates for courses completed earlier', async () => {
    const agent = await learner();
    await Enrollment.updateOne({}, { completedAt: new Date(), percent: 100 });
    const mine = await agent.get('/api/v1/me/certificates').expect(200);
    expect(mine.body.certificates).toHaveLength(1);
  });

  it('is withdrawn after a refund, and deleted with the account', async () => {
    const agent = await learner();
    const code = (await finishCourse(agent)).body.certificateCode as string;
    const user = await User.findOne({ email: 'ana@example.com' });
    const course = await Course.findOne({ slug: SLUG });
    const { revokeFor } = await import('./certificates.service.js');
    await revokeFor(user!._id, course!._id, 'Refunded');

    const check = await request(app).get(`/api/v1/certificates/${code}`).expect(200);
    expect(check.body.certificate.revokedAt).not.toBeNull();
    await request(app).get(`/api/v1/certificates/${code}/pdf`).expect(410);

    await agent.delete('/api/v1/me').send({ password: PASSWORD }).expect(204);
    await request(app).get(`/api/v1/certificates/${code}`).expect(404);
  });
});
