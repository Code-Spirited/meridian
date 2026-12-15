import { z } from 'zod';
import type { CourseSummary } from './catalog.js';

/** Shapes for community features: reviews, wishlist, lesson Q&A and notifications. */

const text = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, { error: `${label} can be up to ${max.toLocaleString('en')} characters.` });

const requiredText = (max: number, label: string, emptyMessage: string) =>
  text(max, label).min(1, { error: emptyMessage });

// ─── Reviews ─────────────────────────────────────────────────────────────────

/** Reviews only count when they come from real experience: this much of the course, done. */
export const REVIEW_MIN_PERCENT = 20;
export const REVIEW_BODY_MAX = 2000;
export const REVIEWS_PAGE_SIZE = 10;

export const reviewInputSchema = z.object({
  rating: z
    .number({ error: 'Choose a star rating.' })
    .int()
    .min(1, { error: 'Choose a star rating.' })
    .max(5),
  body: text(REVIEW_BODY_MAX, 'Reviews').default(''),
});
export type ReviewInput = z.input<typeof reviewInputSchema>;

export const reviewReplySchema = z.object({
  body: requiredText(REVIEW_BODY_MAX, 'Replies', 'Write a reply first.'),
});
export type ReviewReplyInput = z.infer<typeof reviewReplySchema>;

export interface PersonRef {
  /** null when the account was deleted. */
  name: string | null;
  avatarUrl: string | null;
}

export interface ReviewInfo {
  id: string;
  rating: number;
  body: string;
  author: PersonRef;
  createdAt: string;
  updatedAt: string;
  instructorReply: { body: string; repliedAt: string } | null;
  isMine: boolean;
}

export interface RatingSummary {
  ratingAvg: number | null;
  ratingCount: number;
  /** How many reviews gave 1, 2, 3, 4 and 5 stars (index 0 = 1 star). */
  distribution: [number, number, number, number, number];
}

export interface ReviewListResponse {
  summary: RatingSummary;
  items: ReviewInfo[];
  page: number;
  pageSize: number;
  total: number;
  /** True when the viewer is this course's instructor (they may reply). */
  canReply: boolean;
}

export type ReviewEligibility = 'eligible' | 'not_enrolled' | 'needs_progress' | 'is_instructor';

export interface MyReviewResponse {
  review: ReviewInfo | null;
  eligibility: ReviewEligibility;
  progressPercent: number;
}

// ─── Wishlist ────────────────────────────────────────────────────────────────

export interface WishlistResponse {
  /** Published courses only, most recently saved first. */
  courses: CourseSummary[];
}

// ─── Lesson Q&A ──────────────────────────────────────────────────────────────

export const QUESTION_TITLE_MAX = 150;
export const QA_BODY_MAX = 5000;

export const questionInputSchema = z.object({
  title: text(QUESTION_TITLE_MAX, 'Titles').min(5, {
    error: 'Write your question in a few words (at least 5 characters).',
  }),
  body: text(QA_BODY_MAX, 'Details').default(''),
});
export type QuestionInput = z.input<typeof questionInputSchema>;

export const answerInputSchema = z.object({
  body: requiredText(QA_BODY_MAX, 'Answers', 'Write an answer first.'),
});
export type AnswerInput = z.infer<typeof answerInputSchema>;

export interface QaAuthor extends PersonRef {
  isInstructor: boolean;
}

export interface QuestionSummary {
  id: string;
  lessonId: string;
  title: string;
  body: string;
  author: QaAuthor;
  answerCount: number;
  hasInstructorAnswer: boolean;
  createdAt: string;
  /** The viewer may delete it (their own, or they are staff). */
  canDelete: boolean;
}

export interface AnswerInfo {
  id: string;
  body: string;
  author: QaAuthor;
  createdAt: string;
  canDelete: boolean;
}

export interface QuestionDetail extends QuestionSummary {
  answers: AnswerInfo[];
}

/** One row in the instructor's questions inbox. */
export interface StudioQuestion {
  id: string;
  title: string;
  authorName: string | null;
  course: { id: string; slug: string; title: string };
  lesson: { id: string; title: string };
  answerCount: number;
  hasInstructorAnswer: boolean;
  createdAt: string;
}

// ─── Notifications ───────────────────────────────────────────────────────────

export const NOTIFICATION_TYPES = [
  'question_answered',
  'new_question',
  'review_replied',
  'course_approved',
  'course_rejected',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface NotificationInfo {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  /** Where clicking the notification goes, inside the app (always starts with "/"). */
  link: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  items: NotificationInfo[];
  unreadCount: number;
}
