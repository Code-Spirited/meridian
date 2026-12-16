import { trusted, type Types } from 'mongoose';
import {
  ANALYTICS_WEEKS,
  PLATFORM_CURRENCY,
  type AdminOverview,
  type CourseAnalytics,
  type LessonType,
} from '@meridian/shared';
import { STORAGE_BUDGET_BYTES, storageUsedBytes } from '../../lib/storage.js';
import { Certificate } from '../../models/certificate.model.js';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { Lesson } from '../../models/lesson.model.js';
import { Order } from '../../models/order.model.js';
import { Question } from '../../models/question.model.js';
import { Review } from '../../models/review.model.js';
import { TutorUsage } from '../../models/tutor-usage.model.js';
import { User } from '../../models/user.model.js';
import type { UserDocument } from '../../models/user.model.js';
import { loadOwnedCourse } from '../studio/studio.service.js';

/**
 * Analytics. Every number is computed from real records with MongoDB "aggregations":
 * pipelines that filter, group and add up inside the database (like SUM and COUNT in SQL),
 * so only the totals travel to our server, not thousands of documents.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** The Monday (UTC) of the week containing `date`, as "2026-12-14". */
export function weekStartOf(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const daysSinceMonday = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - daysSinceMonday * DAY_MS).toISOString().slice(0, 10);
}

/** The last N week starts, oldest first, so weeks with no enrollments still appear (as 0). */
export function lastWeeks(now: Date, count: number): string[] {
  const current = new Date(`${weekStartOf(now)}T00:00:00Z`).getTime();
  return Array.from({ length: count }, (_, i) =>
    new Date(current - (count - 1 - i) * 7 * DAY_MS).toISOString().slice(0, 10),
  );
}

async function revenueFor(match: Record<string, unknown>) {
  const rows = await Order.aggregate<{ _id: string; total: number; count: number }>([
    { $match: { ...match, status: trusted({ $in: ['paid', 'refunded'] }) } },
    { $group: { _id: '$status', total: { $sum: '$amountCents' }, count: { $sum: 1 } } },
  ]);
  const paid = rows.find((r) => r._id === 'paid');
  const refunded = rows.find((r) => r._id === 'refunded');
  return {
    netCents: paid?.total ?? 0,
    refundedCents: refunded?.total ?? 0,
    paidOrders: paid?.count ?? 0,
  };
}

export async function getCourseAnalytics(
  user: UserDocument,
  courseId: string,
  now = new Date(),
): Promise<CourseAnalytics> {
  const course = await loadOwnedCourse(user, courseId); // your course, or you're an admin
  const id: Types.ObjectId = course._id;
  const active = { courseId: id, status: 'active' };
  const weeks = lastWeeks(now, ANALYTICS_WEEKS);
  const since = new Date(`${weeks[0]}T00:00:00Z`);

  const [summary, perLesson, perWeek, revenue, certificates, questions, lessons] =
    await Promise.all([
      Enrollment.aggregate<{
        enrollments: number;
        completions: number;
        averageProgress: number;
        activeLast30Days: number;
      }>([
        { $match: active },
        {
          $group: {
            _id: null,
            enrollments: { $sum: 1 },
            completions: { $sum: { $cond: [{ $ne: ['$completedAt', null] }, 1, 0] } },
            averageProgress: { $avg: '$percent' },
            activeLast30Days: {
              $sum: {
                $cond: [{ $gte: ['$lastAccessedAt', new Date(now.getTime() - 30 * DAY_MS)] }, 1, 0],
              },
            },
          },
        },
      ]),
      // Drop-off: "unwind" turns one enrollment with 7 completed lessons into 7 rows,
      // then we count rows per lesson.
      Enrollment.aggregate<{ _id: Types.ObjectId; completed: number }>([
        { $match: active },
        { $unwind: '$completedLessonIds' },
        { $group: { _id: '$completedLessonIds', completed: { $sum: 1 } } },
      ]),
      Enrollment.aggregate<{ _id: Date; count: number }>([
        { $match: { courseId: id, createdAt: trusted({ $gte: since }) } },
        {
          $group: {
            _id: {
              $dateTrunc: {
                date: '$createdAt',
                unit: 'week',
                startOfWeek: 'monday',
                timezone: 'UTC',
              },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      revenueFor({ courseId: id }),
      Certificate.countDocuments({ courseId: id, revokedAt: null }),
      Question.countDocuments({ courseId: id }),
      Lesson.find({ courseId: id }, { title: 1, type: 1 }).lean(),
    ]);

  const totals = summary[0];
  const enrollments = totals?.enrollments ?? 0;
  const completedById = new Map(perLesson.map((r) => [r._id.toString(), r.completed]));
  const lessonById = new Map(lessons.map((l) => [l._id.toString(), l]));
  const countByWeek = new Map(perWeek.map((r) => [r._id.toISOString().slice(0, 10), r.count]));

  return {
    course: {
      id: course.id as string,
      title: course.title,
      slug: course.slug,
      status: course.status,
      // Orders are always taken in the platform currency, whatever an old course record says.
      currency: PLATFORM_CURRENCY,
    },
    totals: {
      enrollments,
      activeLast30Days: totals?.activeLast30Days ?? 0,
      completions: totals?.completions ?? 0,
      completionRate: enrollments
        ? Math.round(((totals?.completions ?? 0) / enrollments) * 100)
        : null,
      averageProgress: enrollments ? Math.round(totals?.averageProgress ?? 0) : null,
      revenueCents: revenue.netCents,
      refundedCents: revenue.refundedCents,
      ratingAvg: course.stats?.ratingAvg ?? null,
      ratingCount: course.stats?.ratingCount ?? 0,
      certificates,
      questions,
    },
    enrollmentsByWeek: weeks.map((weekStart) => ({
      weekStart,
      count: countByWeek.get(weekStart) ?? 0,
    })),
    lessons: course.sections.flatMap((section) =>
      section.lessonIds.flatMap((lessonId) => {
        const lesson = lessonById.get(lessonId.toString());
        if (!lesson) return [];
        const completed = completedById.get(lessonId.toString()) ?? 0;
        return [
          {
            id: lessonId.toString(),
            title: lesson.title,
            type: lesson.type as LessonType,
            sectionTitle: section.title,
            completed,
            percent: enrollments ? Math.round((completed / enrollments) * 100) : 0,
          },
        ];
      }),
    ),
  };
}

export async function getAdminOverview(now = new Date()): Promise<AdminOverview> {
  const today = now.toISOString().slice(0, 10);
  const [
    users,
    newUsers,
    instructors,
    courseCounts,
    enrollments,
    completions,
    certificates,
    revenue,
    reviews,
    questions,
    tutorToday,
    storageUsed,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ createdAt: trusted({ $gte: new Date(now.getTime() - 30 * DAY_MS) }) }),
    User.countDocuments({ roles: 'instructor' }),
    Course.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Enrollment.countDocuments({ status: 'active' }),
    Enrollment.countDocuments({ status: 'active', completedAt: trusted({ $ne: null }) }),
    Certificate.countDocuments({ revokedAt: null }),
    revenueFor({}),
    Review.countDocuments(),
    Question.countDocuments(),
    TutorUsage.aggregate<{ total: number }>([
      { $match: { day: today } },
      { $group: { _id: null, total: { $sum: '$count' } } },
    ]),
    storageUsedBytes(),
  ]);
  const byStatus = new Map(courseCounts.map((c) => [c._id, c.count]));
  return {
    currency: PLATFORM_CURRENCY,
    users: { total: users, newLast30Days: newUsers, instructors },
    courses: {
      published: byStatus.get('published') ?? 0,
      inReview: byStatus.get('in_review') ?? 0,
      drafts: (byStatus.get('draft') ?? 0) + (byStatus.get('rejected') ?? 0),
    },
    learning: { enrollments, completions, certificates },
    revenue,
    community: { reviews, questions },
    tutor: { questionsToday: tutorToday[0]?.total ?? 0 },
    storage: { usedBytes: storageUsed, budgetBytes: STORAGE_BUDGET_BYTES },
  };
}
