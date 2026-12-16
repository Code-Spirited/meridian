import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ANALYTICS_WEEKS } from '@meridian/shared';
import { createApp } from '../../app.js';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { Order } from '../../models/order.model.js';
import { User } from '../../models/user.model.js';
import { seedStarterContent } from '../../seed/seed.js';
import { useTestDatabase } from '../../test/database.js';
import { lastWeeks, weekStartOf } from './analytics.service.js';

useTestDatabase();
const app = createApp();
const SLUG = 'how-the-web-works';
const PASSWORD = 'correct horse battery';

beforeEach(async () => {
  await seedStarterContent();
});

async function account(email: string, roles?: string[]) {
  const agent = request.agent(app);
  await agent
    .post('/api/v1/auth/signup')
    .send({ name: email, email, password: PASSWORD })
    .expect(201);
  const user = (await User.findOne({ email }))!;
  if (roles) await User.updateOne({ _id: user._id }, { roles });
  return { agent, user };
}

async function lessonIds() {
  const course = await Course.findOne({ slug: SLUG }).lean();
  return course!.sections.flatMap((s) => s.lessonIds);
}

describe('weeks', () => {
  it('starts weeks on Monday (UTC) and includes empty ones', () => {
    expect(weekStartOf(new Date('2026-12-16T22:00:00Z'))).toBe('2026-12-14'); // a Wednesday
    expect(weekStartOf(new Date('2026-12-14T00:00:00Z'))).toBe('2026-12-14'); // Monday itself
    expect(weekStartOf(new Date('2026-12-20T23:59:00Z'))).toBe('2026-12-14'); // Sunday
    const weeks = lastWeeks(new Date('2026-12-16T12:00:00Z'), 3);
    expect(weeks).toEqual(['2026-11-30', '2026-12-07', '2026-12-14']);
  });
});

describe('course analytics', () => {
  it('is only for the course’s instructor or an admin', async () => {
    const course = await Course.findOne({ slug: SLUG });
    const learner = await account('learner@example.com');
    await learner.agent.get(`/api/v1/studio/courses/${course!.id}/analytics`).expect(403);
    const otherTeacher = await account('other@example.com', ['learner', 'instructor']);
    await otherTeacher.agent.get(`/api/v1/studio/courses/${course!.id}/analytics`).expect(404);
    const admin = await account('admin@example.com', ['learner', 'admin']);
    await admin.agent.get(`/api/v1/studio/courses/${course!.id}/analytics`).expect(200);
  });

  it('counts enrollments, completions, drop-off and revenue from real records', async () => {
    const teacher = await account('teacher@example.com', ['learner', 'instructor']);
    await Course.updateOne({ slug: SLUG }, { instructorId: teacher.user._id });
    const course = (await Course.findOne({ slug: SLUG }))!;
    const ids = await lessonIds();

    // Three learners: one finished, one did 2 lessons, one refunded (doesn't count).
    const [a, b, c] = await Promise.all(
      ['a@example.com', 'b@example.com', 'c@example.com'].map((e) => account(e)),
    );
    await Enrollment.create([
      {
        userId: a!.user._id,
        courseId: course._id,
        completedLessonIds: ids,
        percent: 100,
        completedAt: new Date(),
      },
      {
        userId: b!.user._id,
        courseId: course._id,
        completedLessonIds: ids.slice(0, 2),
        percent: 20,
      },
      {
        userId: c!.user._id,
        courseId: course._id,
        completedLessonIds: ids,
        percent: 100,
        status: 'refunded',
      },
    ]);
    const order = (
      provider: string,
      status: 'paid' | 'refunded' | 'failed',
      amountCents: number,
    ) => ({
      userId: a!.user._id,
      courseId: course._id,
      courseTitle: course.title,
      amountCents,
      currency: 'INR',
      status,
      provider: 'razorpay' as const,
      providerOrderId: provider,
    });
    await Order.create([
      order('order_1', 'paid', 49_900),
      order('order_2', 'refunded', 49_900),
      order('order_3', 'failed', 49_900),
    ]);

    const res = await teacher.agent
      .get(`/api/v1/studio/courses/${course.id}/analytics`)
      .expect(200);
    const { totals, lessons, enrollmentsByWeek } = res.body.analytics;
    expect(totals).toMatchObject({
      enrollments: 2,
      completions: 1,
      completionRate: 50,
      averageProgress: 60,
      revenueCents: 49_900,
      refundedCents: 49_900,
    });
    expect(lessons).toHaveLength(ids.length);
    expect(lessons[0]).toMatchObject({ completed: 2, percent: 100 });
    expect(lessons[2]).toMatchObject({ completed: 1, percent: 50 });
    expect(enrollmentsByWeek).toHaveLength(ANALYTICS_WEEKS);
    expect(enrollmentsByWeek.at(-1).count).toBe(3); // all three enrolled this week
  });

  it('shows honest empty numbers for a course nobody has taken yet', async () => {
    const admin = await account('admin@example.com', ['learner', 'admin']);
    const course = await Course.findOne({ slug: SLUG });
    const res = await admin.agent.get(`/api/v1/studio/courses/${course!.id}/analytics`).expect(200);
    expect(res.body.analytics.totals).toMatchObject({
      enrollments: 0,
      completionRate: null,
      averageProgress: null,
      revenueCents: 0,
    });
  });
});

describe('admin overview', () => {
  it('is admin-only and adds up the whole platform', async () => {
    const learner = await account('learner@example.com');
    await learner.agent.get('/api/v1/admin/overview').expect(403);
    const admin = await account('admin@example.com', ['learner', 'admin']);
    await learner.agent.post(`/api/v1/courses/${SLUG}/enroll`).expect(201);
    const res = await admin.agent.get('/api/v1/admin/overview').expect(200);
    expect(res.body.overview).toMatchObject({
      users: { total: 3 }, // learner, admin, and the seeded Meridian Team account
      learning: { enrollments: 1, completions: 0 },
      revenue: { netCents: 0 },
    });
    expect(res.body.overview.courses.published).toBeGreaterThan(0);
  });
});
