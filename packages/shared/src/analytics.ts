import type { LessonType } from './catalog.js';

/** Numbers for instructors and admins. Every one is computed from real records. */

export const ANALYTICS_WEEKS = 12;

export interface CourseAnalytics {
  course: { id: string; title: string; slug: string; status: string; currency: string };
  totals: {
    /** People with access now (refunded purchases don't count). */
    enrollments: number;
    /** Opened the course in the last 30 days. */
    activeLast30Days: number;
    completions: number;
    /** Percent of enrollments that finished; null with no enrollments yet. */
    completionRate: number | null;
    averageProgress: number | null;
    /** Paid minus refunded, in the smallest unit (paise). */
    revenueCents: number;
    refundedCents: number;
    ratingAvg: number | null;
    ratingCount: number;
    certificates: number;
    questions: number;
  };
  /** Newest last. `weekStart` is a Monday (UTC), "2026-12-14". */
  enrollmentsByWeek: { weekStart: string; count: number }[];
  /** Lessons in curriculum order: how many learners completed each one. */
  lessons: {
    id: string;
    title: string;
    type: LessonType;
    sectionTitle: string;
    completed: number;
    /** completed ÷ enrollments × 100, rounded. */
    percent: number;
  }[];
}

export interface AdminOverview {
  currency: string;
  users: { total: number; newLast30Days: number; instructors: number };
  courses: { published: number; inReview: number; drafts: number };
  learning: { enrollments: number; completions: number; certificates: number };
  revenue: { netCents: number; refundedCents: number; paidOrders: number };
  community: { reviews: number; questions: number };
  tutor: { questionsToday: number };
  /** Files Meridian keeps (covers, photos, videos) against its storage budget. */
  storage: { usedBytes: number; budgetBytes: number };
}
