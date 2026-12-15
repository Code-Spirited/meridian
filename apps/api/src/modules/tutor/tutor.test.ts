import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as AiAdapter from '../../lib/ai.js';

// Switch the tutor on with fake keys, then replace the AI with a stand-in.
vi.hoisted(() => {
  process.env.GEMINI_API_KEY = 'fake-gemini-key-for-tests-0000';
});
const ai = vi.hoisted(() => ({ startChat: vi.fn() }));
vi.mock('../../lib/ai.js', async (importOriginal) => ({
  ...(await importOriginal<typeof AiAdapter>()),
  ...ai,
}));

const { createApp } = await import('../../app.js');
const { AppError } = await import('../../middleware/errors.js');
const { Course } = await import('../../models/course.model.js');
const { Lesson } = await import('../../models/lesson.model.js');
const { TutorUsage } = await import('../../models/tutor-usage.model.js');
const { seedStarterContent } = await import('../../seed/seed.js');
const { useTestDatabase } = await import('../../test/database.js');
const { TUTOR_DAILY_LIMIT, TUTOR_PREVIEW_DAILY_LIMIT } = await import('@meridian/shared');

useTestDatabase();
const app = createApp();
const SLUG = 'how-the-web-works';

beforeEach(async () => {
  await seedStarterContent();
  ai.startChat.mockReset();
  ai.startChat.mockImplementation(async () => ({
    provider: 'gemini',
    chunks: (async function* () {
      yield 'DNS is ';
      yield 'an address book.';
    })(),
  }));
});

async function signedIn(enroll: boolean) {
  const agent = request.agent(app);
  await agent
    .post('/api/v1/auth/signup')
    .send({ name: 'Ana', email: 'ana@example.com', password: 'correct horse battery' })
    .expect(201);
  if (enroll) await agent.post(`/api/v1/courses/${SLUG}/enroll`).expect(201);
  return agent;
}

async function lessons() {
  const course = await Course.findOne({ slug: SLUG }).lean();
  const all = await Lesson.find({ courseId: course!._id }).lean();
  return {
    preview: all.find((l) => l.isPreview)!,
    locked: all.find((l) => !l.isPreview && l.type === 'article')!,
    quiz: all.find((l) => l.type === 'quiz')!,
  };
}

const ask = (
  agent: ReturnType<typeof request.agent>,
  lessonId: unknown,
  message = 'What is DNS?',
) => agent.post(`/api/v1/learn/${SLUG}/lessons/${String(lessonId)}/tutor`).send({ message });

/** Turns the NDJSON answer (one JSON object per line) into a list of events. */
const events = (text: string) =>
  text
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as { type: string; text?: string; remaining?: number });

describe('the AI tutor', () => {
  it('requires sign-in', async () => {
    const { preview } = await lessons();
    await request(app)
      .post(`/api/v1/learn/${SLUG}/lessons/${preview._id}/tutor`)
      .send({ message: 'Hi' })
      .expect(401);
  });

  it('uses the same door as the lesson: no enrollment, no locked lessons', async () => {
    const agent = await signedIn(false);
    const { locked } = await lessons();
    const res = await ask(agent, locked._id).expect(403);
    expect(res.body.error.code).toBe('NOT_ENROLLED');
    expect(ai.startChat).not.toHaveBeenCalled();
  });

  it('streams a grounded answer to an enrolled learner', async () => {
    const agent = await signedIn(true);
    const { locked } = await lessons();
    const res = await ask(agent, locked._id).expect(200);
    expect(res.headers['content-type']).toContain('application/x-ndjson');

    const list = events(res.text);
    expect(list[0]).toEqual({ type: 'start', remaining: TUTOR_DAILY_LIMIT - 1 });
    expect(
      list
        .filter((e) => e.type === 'delta')
        .map((e) => e.text)
        .join(''),
    ).toBe('DNS is an address book.');
    expect(list.at(-1)).toEqual({ type: 'done' });

    // Grounding: the AI received this lesson's own text and the learner's question.
    const call = ai.startChat.mock.calls[0]![0];
    expect(call.system).toContain(locked.title);
    expect(call.system).toContain(locked.article!.body.slice(0, 40));
    expect(call.messages.at(-1)).toEqual({ role: 'user', content: 'What is DNS?' });
  });

  it('never gives the AI a quiz’s correct answers', async () => {
    const agent = await signedIn(true);
    const { quiz } = await lessons();
    await ask(agent, quiz._id, 'Which one is right?').expect(200);
    const full = await Lesson.findById(quiz._id).select('+quiz.questions.correctOptionIds').lean();
    const system = ai.startChat.mock.calls[0]![0].system as string;
    expect(system).toContain('Do NOT give away');
    for (const q of full!.quiz!.questions) {
      expect(system).not.toContain(q.explanation || 'never-matches');
    }
  });

  it('gives a smaller daily allowance on free previews', async () => {
    const agent = await signedIn(false);
    const { preview } = await lessons();
    const status = await agent
      .get(`/api/v1/learn/${SLUG}/lessons/${preview._id}/tutor`)
      .expect(200);
    expect(status.body.status).toMatchObject({
      enabled: true,
      dailyLimit: TUTOR_PREVIEW_DAILY_LIMIT,
    });

    for (let i = 0; i < TUTOR_PREVIEW_DAILY_LIMIT; i++) await ask(agent, preview._id).expect(200);
    const res = await ask(agent, preview._id).expect(429);
    expect(res.body.error.code).toBe('TUTOR_LIMIT');
  });

  it('does not count a question when the AI is unavailable', async () => {
    ai.startChat.mockRejectedValue(new AppError(503, 'TUTOR_UNAVAILABLE', 'busy'));
    const agent = await signedIn(true);
    const { locked } = await lessons();
    const res = await ask(agent, locked._id).expect(503);
    expect(res.body.error.code).toBe('TUTOR_UNAVAILABLE');
    expect(await TutorUsage.countDocuments()).toBe(0);
  });

  it('tells the learner when an answer is cut off midway', async () => {
    ai.startChat.mockImplementation(async () => ({
      provider: 'groq',
      chunks: (async function* () {
        yield 'Half an ';
        throw new Error('connection lost');
      })(),
    }));
    const agent = await signedIn(true);
    const { locked } = await lessons();
    const list = events((await ask(agent, locked._id).expect(200)).text);
    expect(list.at(-1)).toMatchObject({ type: 'error' });
  });

  it('rejects empty or overly long questions', async () => {
    const agent = await signedIn(true);
    const { locked } = await lessons();
    await ask(agent, locked._id, '   ').expect(400);
    await ask(agent, locked._id, 'x'.repeat(1001)).expect(400);
  });
});
