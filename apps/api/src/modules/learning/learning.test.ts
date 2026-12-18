import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { LearningDay } from '../../models/learning-day.model.js';
import { Lesson } from '../../models/lesson.model.js';
import { Note } from '../../models/note.model.js';
import { QuizAttempt } from '../../models/quiz-attempt.model.js';
import { seedStarterContent } from '../../seed/seed.js';
import { useTestDatabase } from '../../test/database.js';

useTestDatabase();
const app = createApp();
const SLUG = 'how-the-web-works';
const ana = { name: 'Ana Silva', email: 'ana@example.com', password: 'correct horse battery' };

beforeEach(async () => {
  await seedStarterContent();
});

async function signedIn(user = ana) {
  const agent = request.agent(app);
  await agent.post('/api/v1/auth/signup').send(user).expect(201);
  return agent;
}

async function enrolledAgent() {
  const agent = await signedIn();
  await agent.post(`/api/v1/courses/${SLUG}/enroll`).expect(201);
  return agent;
}

async function lessonsInOrder() {
  const course = await Course.findOne({ slug: SLUG }).lean();
  const ids = course!.sections.flatMap((s) => s.lessonIds.map((id) => id.toString()));
  const lessons = await Lesson.find({ courseId: course!._id })
    .select('+quiz.questions.correctOptionIds')
    .lean();
  const byId = new Map(lessons.map((l) => [l._id.toString(), l]));
  return ids.map((id) => byId.get(id)!);
}

/** The right answers, read straight from the database (as only the server can). */
function correctAnswers(lesson: Awaited<ReturnType<typeof lessonsInOrder>>[number]) {
  return lesson.quiz!.questions.map((q) => ({
    questionId: q._id.toString(),
    optionIds: q.correctOptionIds.map((id) => id.toString()),
  }));
}

describe('enrolling', () => {
  it('requires sign-in', async () => {
    await request(app).post(`/api/v1/courses/${SLUG}/enroll`).expect(401);
  });

  it('enrolls in a free course once, even when clicked twice', async () => {
    const agent = await signedIn();
    await agent.post(`/api/v1/courses/${SLUG}/enroll`).expect(201);
    await agent.post(`/api/v1/courses/${SLUG}/enroll`).expect(201);
    expect(await Enrollment.countDocuments()).toBe(1);
    const course = await Course.findOne({ slug: SLUG });
    expect(course!.stats!.enrollmentCount).toBe(1);
  });

  it('refuses to enroll in a paid course without payment', async () => {
    await Course.updateOne({ slug: SLUG }, { priceCents: 2900 });
    const agent = await signedIn();
    const res = await agent.post(`/api/v1/courses/${SLUG}/enroll`).expect(402);
    expect(res.body.error.code).toBe('PAYMENT_REQUIRED');
  });
});

describe('opening lessons', () => {
  it('lets visitors open free-preview lessons only', async () => {
    const [preview, locked] = await lessonsInOrder();
    expect(preview!.isPreview).toBe(true);

    const open = await request(app)
      .get(`/api/v1/learn/${SLUG}/lessons/${preview!._id}`)
      .expect(200);
    expect(open.body.access).toBe('preview');
    expect(open.body.lesson.article.body).toContain('example.com');

    const closed = await request(app)
      .get(`/api/v1/learn/${SLUG}/lessons/${locked!._id}`)
      .expect(403);
    expect(closed.body.error.code).toBe('NOT_ENROLLED');
  });

  it('gives enrolled learners every lesson, and never the quiz answers', async () => {
    const agent = await enrolledAgent();
    const quiz = (await lessonsInOrder()).find((l) => l.type === 'quiz')!;
    const res = await agent.get(`/api/v1/learn/${SLUG}/lessons/${quiz._id}`).expect(200);
    expect(res.body.access).toBe('enrolled');
    expect(res.body.lesson.quiz.questions.length).toBeGreaterThan(0);
    expect(JSON.stringify(res.body)).not.toContain('correctOptionIds');
  });

  it('rejects a lesson that belongs to another course', async () => {
    const agent = await enrolledAgent();
    const other = await Course.findOne({ slug: 'study-smarter' });
    const otherLesson = await Lesson.findOne({ courseId: other!._id });
    await agent.get(`/api/v1/learn/${SLUG}/lessons/${otherLesson!._id}`).expect(404);
  });
});

describe('progress', () => {
  it('completes an article once, counting its minutes once', async () => {
    const agent = await enrolledAgent();
    const [first] = await lessonsInOrder();
    const res = await agent
      .post(`/api/v1/learn/${SLUG}/lessons/${first!._id}/complete`)
      .expect(200);
    expect(res.body.progress.percent).toBe(8); // 1 of 12 lessons, rounded
    await agent.post(`/api/v1/learn/${SLUG}/lessons/${first!._id}/complete`).expect(200);

    const day = await LearningDay.findOne();
    expect(day!.lessonsCompleted).toBe(1);
    expect(day!.minutes).toBe(Math.round(first!.durationSec / 60));
  });

  it('measures progress against the lessons a course has NOW (removed lessons stop counting)', async () => {
    const agent = await enrolledAgent();
    const [first, second] = await lessonsInOrder();
    await agent.post(`/api/v1/learn/${SLUG}/lessons/${first!._id}/complete`).expect(200);
    await agent.post(`/api/v1/learn/${SLUG}/lessons/${second!._id}/complete`).expect(200);

    // The instructor removes the first lesson after the learner completed it.
    await Course.updateOne({ slug: SLUG }, { $pull: { 'sections.$[].lessonIds': first!._id } });

    const outline = await agent.get(`/api/v1/learn/${SLUG}`).expect(200);
    expect(outline.body.enrollment.completedLessonIds).toEqual([second!._id.toString()]);
    expect(outline.body.enrollment.percent).toBe(9); // 1 of 11, not a stale 17%
    const mine = await agent.get('/api/v1/me/courses').expect(200);
    expect(mine.body.courses[0].enrollment.percent).toBe(9);
    const stats = await agent.get('/api/v1/me/learning-stats').expect(200);
    expect(stats.body.stats.lessonsCompleted).toBe(1);
  });

  it('does not let quizzes be completed without passing', async () => {
    const agent = await enrolledAgent();
    const quiz = (await lessonsInOrder()).find((l) => l.type === 'quiz')!;
    const res = await agent.post(`/api/v1/learn/${SLUG}/lessons/${quiz._id}/complete`).expect(400);
    expect(res.body.error.code).toBe('QUIZ_NOT_PASSED');
  });

  it('remembers the last lesson for "Continue"', async () => {
    const agent = await enrolledAgent();
    const lessons = await lessonsInOrder();
    await agent.post(`/api/v1/learn/${SLUG}/lessons/${lessons[3]!._id}/visit`).expect(204);
    const res = await agent.get('/api/v1/me/courses').expect(200);
    expect(res.body.courses[0].nextLesson.id).toBe(lessons[3]!._id.toString());
  });

  it('finishes the course when every lesson is complete (and says so once)', async () => {
    const agent = await enrolledAgent();
    let justCompleted = 0;
    for (const lesson of await lessonsInOrder()) {
      // The same time zone throughout, as the real website sends it with every request.
      // (Without it, between midnight and 05:30 in India the lessons landed on "yesterday".)
      const res =
        lesson.type === 'quiz'
          ? await agent
              .post(`/api/v1/learn/${SLUG}/lessons/${lesson._id}/quiz-attempts`)
              .set('X-Time-Zone', 'Asia/Kolkata')
              .send({ answers: correctAnswers(lesson) })
              .expect(200)
          : await agent
              .post(`/api/v1/learn/${SLUG}/lessons/${lesson._id}/complete`)
              .set('X-Time-Zone', 'Asia/Kolkata')
              .expect(200);
      if (res.body.courseJustCompleted) justCompleted += 1;
    }
    expect(justCompleted).toBe(1);

    const mine = await agent.get('/api/v1/me/courses').expect(200);
    expect(mine.body.courses[0].enrollment.percent).toBe(100);
    expect(mine.body.courses[0].nextLesson).toBeNull();

    const stats = await agent
      .get('/api/v1/me/learning-stats')
      .set('X-Time-Zone', 'Asia/Kolkata')
      .expect(200);
    expect(stats.body.stats).toMatchObject({
      coursesCompleted: 1,
      lessonsCompleted: 12,
      streakDays: 1,
      activeToday: true,
    });
  });
});

describe('quizzes', () => {
  it('grades on the server and explains every answer', async () => {
    const agent = await enrolledAgent();
    const quiz = (await lessonsInOrder()).find((l) => l.type === 'quiz')!;

    const wrong = await agent
      .post(`/api/v1/learn/${SLUG}/lessons/${quiz._id}/quiz-attempts`)
      .send({ answers: [] })
      .expect(200);
    expect(wrong.body).toMatchObject({ passed: false, scorePercent: 0 });
    expect(wrong.body.results.every((r: { explanation: string }) => r.explanation.length > 0)).toBe(
      true,
    );
    expect(wrong.body.progress.completedLessonIds).not.toContain(quiz._id.toString());

    const right = await agent
      .post(`/api/v1/learn/${SLUG}/lessons/${quiz._id}/quiz-attempts`)
      .send({ answers: correctAnswers(quiz) })
      .expect(200);
    expect(right.body).toMatchObject({ passed: true, scorePercent: 100 });
    expect(right.body.progress.completedLessonIds).toContain(quiz._id.toString());
    expect(await QuizAttempt.countDocuments()).toBe(2);

    const lesson = await agent.get(`/api/v1/learn/${SLUG}/lessons/${quiz._id}`).expect(200);
    expect(lesson.body).toMatchObject({ completed: true, bestScore: 100 });
  });

  it('counts a multiple-answer question as correct only with exactly the right options', async () => {
    const agent = await enrolledAgent();
    const quiz = (await lessonsInOrder()).find((l) =>
      l.quiz?.questions.some((q) => q.kind === 'multiple'),
    )!;
    const answers = correctAnswers(quiz);
    const multiIndex = quiz.quiz!.questions.findIndex((q) => q.kind === 'multiple');
    answers[multiIndex] = {
      ...answers[multiIndex]!,
      optionIds: answers[multiIndex]!.optionIds.slice(1),
    };

    const res = await agent
      .post(`/api/v1/learn/${SLUG}/lessons/${quiz._id}/quiz-attempts`)
      .send({ answers })
      .expect(200);
    expect(res.body.results[multiIndex].correct).toBe(false);
  });
});

describe('notes', () => {
  it('lets learners keep private notes on a lesson', async () => {
    const agent = await enrolledAgent();
    const [lesson] = await lessonsInOrder();
    const path = `/api/v1/learn/${SLUG}/lessons/${lesson!._id}/notes`;

    const created = await agent.post(path).send({ body: '  DNS = address book  ' }).expect(201);
    expect(created.body.note.body).toBe('DNS = address book');
    await agent
      .patch(`/api/v1/notes/${created.body.note.id}`)
      .send({ body: 'DNS: names → numbers' })
      .expect(200);

    const list = await agent.get(path).expect(200);
    expect(list.body.notes.map((n: { body: string }) => n.body)).toEqual(['DNS: names → numbers']);

    // Someone else can't touch it.
    const bob = await signedIn({ ...ana, email: 'bob@example.com', name: 'Bob' });
    await bob.patch(`/api/v1/notes/${created.body.note.id}`).send({ body: 'hacked' }).expect(404);
    await bob.delete(`/api/v1/notes/${created.body.note.id}`).expect(404);

    await agent.delete(`/api/v1/notes/${created.body.note.id}`).expect(204);
    expect(await Note.countDocuments()).toBe(0);
  });

  it('requires enrollment for notes', async () => {
    const agent = await signedIn();
    const [lesson] = await lessonsInOrder();
    await agent
      .post(`/api/v1/learn/${SLUG}/lessons/${lesson!._id}/notes`)
      .send({ body: 'hi' })
      .expect(403);
  });
});

describe('deleting an account', () => {
  it('removes learning data and corrects the enrollment count', async () => {
    const agent = await enrolledAgent();
    const [lesson] = await lessonsInOrder();
    await agent.post(`/api/v1/learn/${SLUG}/lessons/${lesson!._id}/complete`);
    await agent.post(`/api/v1/learn/${SLUG}/lessons/${lesson!._id}/notes`).send({ body: 'note' });

    await agent.delete('/api/v1/me').send({ password: ana.password }).expect(204);
    expect(await Enrollment.countDocuments()).toBe(0);
    expect(await Note.countDocuments()).toBe(0);
    expect(await LearningDay.countDocuments()).toBe(0);
    expect((await Course.findOne({ slug: SLUG }))!.stats!.enrollmentCount).toBe(0);
  });
});
