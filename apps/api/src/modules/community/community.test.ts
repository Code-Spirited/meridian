import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { Answer } from '../../models/answer.model.js';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { Notification } from '../../models/notification.model.js';
import { Question } from '../../models/question.model.js';
import { Review } from '../../models/review.model.js';
import { User } from '../../models/user.model.js';
import { WishlistItem } from '../../models/wishlist-item.model.js';
import { seedStarterContent } from '../../seed/seed.js';
import { useTestDatabase } from '../../test/database.js';

useTestDatabase();
const app = createApp();
const SLUG = 'how-the-web-works';
const PASSWORD = 'correct horse battery';

beforeEach(async () => {
  await seedStarterContent();
});

async function account(email: string) {
  const agent = request.agent(app);
  await agent
    .post('/api/v1/auth/signup')
    .send({ name: email.split('@')[0], email, password: PASSWORD })
    .expect(201);
  const user = await User.findOne({ email });
  return { agent, user: user! };
}

/** Signs up a learner, enrolls them and sets their progress directly. */
async function learner(email: string, percent = 50) {
  const { agent, user } = await account(email);
  await agent.post(`/api/v1/courses/${SLUG}/enroll`).expect(201);
  await Enrollment.updateOne({ userId: user._id }, { percent });
  return { agent, user };
}

/** Makes a new account the instructor of the test course. */
async function instructor() {
  const result = await account('teacher@example.com');
  await User.updateOne({ _id: result.user._id }, { roles: ['learner', 'instructor'] });
  await Course.updateOne({ slug: SLUG }, { instructorId: result.user._id });
  return result;
}

async function firstLessonId() {
  const course = await Course.findOne({ slug: SLUG }).lean();
  return course!.sections[0]!.lessonIds[0]!.toString();
}

const courseStats = async () => (await Course.findOne({ slug: SLUG }).lean())!.stats!;

describe('reviews', () => {
  it('only accepts reviews from learners with real progress', async () => {
    const visitor = await account('visitor@example.com');
    const notEnrolled = await visitor.agent
      .put(`/api/v1/courses/${SLUG}/reviews/mine`)
      .send({ rating: 5 })
      .expect(403);
    expect(notEnrolled.body.error.code).toBe('NOT_ENROLLED');

    const { agent } = await learner('new@example.com', 5);
    const early = await agent
      .put(`/api/v1/courses/${SLUG}/reviews/mine`)
      .send({ rating: 5 })
      .expect(403);
    expect(early.body.error.code).toBe('NEEDS_PROGRESS');
    const mine = await agent.get(`/api/v1/courses/${SLUG}/reviews/mine`).expect(200);
    expect(mine.body.eligibility).toBe('needs_progress');
  });

  it('keeps one review per person and an exact average', async () => {
    const ana = await learner('ana@example.com');
    const ben = await learner('ben@example.com');
    await ana.agent
      .put(`/api/v1/courses/${SLUG}/reviews/mine`)
      .send({ rating: 4, body: 'Clear and calm.' })
      .expect(200);
    await ana.agent.put(`/api/v1/courses/${SLUG}/reviews/mine`).send({ rating: 5 }).expect(200);
    await ben.agent.put(`/api/v1/courses/${SLUG}/reviews/mine`).send({ rating: 2 }).expect(200);

    expect(await Review.countDocuments()).toBe(2);
    expect(await courseStats()).toMatchObject({ ratingAvg: 3.5, ratingCount: 2 });

    const list = await request(app).get(`/api/v1/courses/${SLUG}/reviews`).expect(200);
    expect(list.body.summary.distribution).toEqual([0, 1, 0, 0, 1]);
    expect(list.body.items).toHaveLength(2);
    expect(list.body.items[0].author.name).toBe('ben');
    expect(JSON.stringify(list.body)).not.toContain('@example.com'); // emails stay private

    await ben.agent.delete(`/api/v1/courses/${SLUG}/reviews/mine`).expect(204);
    expect(await courseStats()).toMatchObject({ ratingAvg: 5, ratingCount: 1 });
  });

  it('rejects ratings outside 1–5', async () => {
    const { agent } = await learner('ana@example.com');
    await agent.put(`/api/v1/courses/${SLUG}/reviews/mine`).send({ rating: 6 }).expect(400);
    await agent.put(`/api/v1/courses/${SLUG}/reviews/mine`).send({ rating: 0 }).expect(400);
  });

  it('lets only the instructor reply, and tells the reviewer', async () => {
    const ana = await learner('ana@example.com');
    const teacher = await instructor();
    const saved = await ana.agent
      .put(`/api/v1/courses/${SLUG}/reviews/mine`)
      .send({ rating: 3, body: 'Needs more examples.' })
      .expect(200);
    const reviewId = saved.body.review.id;

    await ana.agent.put(`/api/v1/reviews/${reviewId}/reply`).send({ body: 'Thanks!' }).expect(403);
    const reply = await teacher.agent
      .put(`/api/v1/reviews/${reviewId}/reply`)
      .send({ body: 'Thank you, more examples are coming.' })
      .expect(200);
    expect(reply.body.review.instructorReply.body).toContain('examples are coming');

    const inbox = await ana.agent.get('/api/v1/me/notifications').expect(200);
    expect(inbox.body.unreadCount).toBe(1);
    expect(inbox.body.items[0]).toMatchObject({ type: 'review_replied', read: false });
    expect(inbox.body.items[0].link).toBe(`/courses/${SLUG}#reviews`);
  });

  it('does not let instructors review their own course', async () => {
    const teacher = await instructor();
    const mine = await teacher.agent.get(`/api/v1/courses/${SLUG}/reviews/mine`).expect(200);
    expect(mine.body.eligibility).toBe('is_instructor');
    await teacher.agent.put(`/api/v1/courses/${SLUG}/reviews/mine`).send({ rating: 5 }).expect(403);
  });
});

describe('wishlist', () => {
  it('saves, lists and removes courses; twice is harmless', async () => {
    const { agent } = await account('ana@example.com');
    const course = await Course.findOne({ slug: SLUG });
    await agent.put(`/api/v1/me/wishlist/${course!.id}`).expect(204);
    await agent.put(`/api/v1/me/wishlist/${course!.id}`).expect(204);
    expect(await WishlistItem.countDocuments()).toBe(1);

    const list = await agent.get('/api/v1/me/wishlist').expect(200);
    expect(list.body.courses.map((c: { slug: string }) => c.slug)).toEqual([SLUG]);

    await agent.delete(`/api/v1/me/wishlist/${course!.id}`).expect(204);
    expect((await agent.get('/api/v1/me/wishlist').expect(200)).body.courses).toEqual([]);
  });

  it('refuses unknown courses and hides unpublished ones', async () => {
    const { agent } = await account('ana@example.com');
    await agent.put('/api/v1/me/wishlist/0123456789abcdef01234567').expect(404);
    const course = await Course.findOne({ slug: SLUG });
    await agent.put(`/api/v1/me/wishlist/${course!.id}`).expect(204);
    await Course.updateOne({ slug: SLUG }, { status: 'archived' });
    expect((await agent.get('/api/v1/me/wishlist').expect(200)).body.courses).toEqual([]);
  });

  it('requires sign-in', async () => {
    await request(app).get('/api/v1/me/wishlist').expect(401);
  });
});

describe('lesson Q&A', () => {
  it('is only open to enrolled learners and staff', async () => {
    const lessonId = await firstLessonId();
    const outsider = await account('outsider@example.com');
    const res = await outsider.agent
      .get(`/api/v1/learn/${SLUG}/lessons/${lessonId}/questions`)
      .expect(403);
    expect(res.body.error.code).toBe('NOT_ENROLLED');

    const teacher = await instructor();
    await teacher.agent.get(`/api/v1/learn/${SLUG}/lessons/${lessonId}/questions`).expect(200);
  });

  it('asks, answers, marks the instructor and notifies both sides', async () => {
    const lessonId = await firstLessonId();
    const ana = await learner('ana@example.com');
    const teacher = await instructor();

    const asked = await ana.agent
      .post(`/api/v1/learn/${SLUG}/lessons/${lessonId}/questions`)
      .send({ title: 'Why does DNS cache answers?' })
      .expect(201);
    const questionId = asked.body.question.id;

    // The instructor hears about the new question…
    const teacherInbox = await teacher.agent.get('/api/v1/me/notifications').expect(200);
    expect(teacherInbox.body.items[0]).toMatchObject({ type: 'new_question' });
    expect(teacherInbox.body.items[0].link).toBe(
      `/learn/${SLUG}/${lessonId}?question=${questionId}`,
    );

    // …the instructor answers (marked by the server, not the browser)…
    const answered = await teacher.agent
      .post(`/api/v1/questions/${questionId}/answers`)
      .send({ body: 'So repeat visits are fast.', isInstructor: false })
      .expect(201);
    expect(answered.body.question.answers[0].author.isInstructor).toBe(true);
    expect(answered.body.question).toMatchObject({ answerCount: 1, hasInstructorAnswer: true });

    // …and the learner is told.
    const anaInbox = await ana.agent.get('/api/v1/me/notifications').expect(200);
    expect(anaInbox.body.items[0]).toMatchObject({ type: 'question_answered' });

    // The inbox no longer lists it as unanswered.
    const unanswered = await teacher.agent.get('/api/v1/studio/questions').expect(200);
    expect(unanswered.body.questions).toEqual([]);
    const all = await teacher.agent.get('/api/v1/studio/questions?filter=all').expect(200);
    expect(all.body.questions[0]).toMatchObject({ title: 'Why does DNS cache answers?' });
  });

  it('lets people delete only their own posts (staff may moderate)', async () => {
    const lessonId = await firstLessonId();
    const ana = await learner('ana@example.com');
    const ben = await learner('ben@example.com');
    const teacher = await instructor();
    const asked = await ana.agent
      .post(`/api/v1/learn/${SLUG}/lessons/${lessonId}/questions`)
      .send({ title: 'What is a TCP handshake?' })
      .expect(201);
    const questionId = asked.body.question.id;
    const answered = await ben.agent
      .post(`/api/v1/questions/${questionId}/answers`)
      .send({ body: 'A three-step hello.' })
      .expect(201);
    const answerId = answered.body.question.answers[0].id;

    await ana.agent.delete(`/api/v1/answers/${answerId}`).expect(403);
    await ben.agent.delete(`/api/v1/questions/${questionId}`).expect(403);
    await teacher.agent.delete(`/api/v1/answers/${answerId}`).expect(204);
    expect((await Question.findById(questionId))!.answerCount).toBe(0);
    await ana.agent.delete(`/api/v1/questions/${questionId}`).expect(204);
    expect(await Question.countDocuments()).toBe(0);
  });

  it('rejects a lesson from another course', async () => {
    const ana = await learner('ana@example.com');
    const other = await Course.findOne({ slug: 'study-smarter' }).lean();
    const otherLesson = other!.sections[0]!.lessonIds[0]!.toString();
    await ana.agent.get(`/api/v1/learn/${SLUG}/lessons/${otherLesson}/questions`).expect(404);
  });
});

describe('notifications', () => {
  it('marks one or all as read, and only your own', async () => {
    const ana = await account('ana@example.com');
    const ben = await account('ben@example.com');
    const make = (title: string) =>
      Notification.create({ userId: ana.user._id, type: 'new_question', title, link: '/home' });
    const first = await make('One');
    await make('Two');

    await ben.agent.post(`/api/v1/me/notifications/${first.id}/read`).expect(204);
    expect((await Notification.findById(first.id))!.readAt).toBeNull();

    await ana.agent.post(`/api/v1/me/notifications/${first.id}/read`).expect(204);
    expect((await ana.agent.get('/api/v1/me/notifications')).body.unreadCount).toBe(1);
    await ana.agent.post('/api/v1/me/notifications/read-all').expect(204);
    expect((await ana.agent.get('/api/v1/me/notifications')).body.unreadCount).toBe(0);
  });

  it('tells the instructor when their course is approved', async () => {
    const teacher = await instructor();
    await Course.updateOne({ slug: SLUG }, { status: 'in_review', submittedAt: new Date() });
    const admin = await account('admin@example.com');
    await User.updateOne({ _id: admin.user._id }, { roles: ['learner', 'admin'] });
    const course = await Course.findOne({ slug: SLUG });
    await admin.agent.post(`/api/v1/admin/courses/${course!.id}/approve`).expect(204);
    const inbox = await teacher.agent.get('/api/v1/me/notifications').expect(200);
    expect(inbox.body.items[0]).toMatchObject({
      type: 'course_approved',
      link: `/courses/${SLUG}`,
    });
  });
});

describe('deleting an account', () => {
  it('removes reviews, wishlist and notifications, and anonymizes Q&A', async () => {
    const lessonId = await firstLessonId();
    const ana = await learner('ana@example.com');
    const ben = await learner('ben@example.com');
    await ana.agent.put(`/api/v1/courses/${SLUG}/reviews/mine`).send({ rating: 1 }).expect(200);
    await ben.agent.put(`/api/v1/courses/${SLUG}/reviews/mine`).send({ rating: 5 }).expect(200);
    const course = await Course.findOne({ slug: SLUG });
    await ana.agent.put(`/api/v1/me/wishlist/${course!.id}`).expect(204);
    const asked = await ana.agent
      .post(`/api/v1/learn/${SLUG}/lessons/${lessonId}/questions`)
      .send({ title: 'Is HTTPS slower than HTTP?' })
      .expect(201);
    await ben.agent
      .post(`/api/v1/questions/${asked.body.question.id}/answers`)
      .send({ body: 'Barely, today.' })
      .expect(201);

    await ana.agent.delete('/api/v1/me').send({ password: PASSWORD }).expect(204);

    expect(await courseStats()).toMatchObject({ ratingAvg: 5, ratingCount: 1 });
    expect(await WishlistItem.countDocuments()).toBe(0);
    const question = await Question.findById(asked.body.question.id);
    expect(question!.userId).toBeNull();
    expect(await Answer.countDocuments()).toBe(1);

    const thread = await ben.agent.get(`/api/v1/questions/${question!.id}`).expect(200);
    expect(thread.body.question.author.name).toBeNull();
  });
});
