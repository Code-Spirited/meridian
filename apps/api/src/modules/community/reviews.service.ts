import { isValidObjectId, trusted, type Types } from 'mongoose';
import {
  REVIEW_MIN_PERCENT,
  REVIEWS_PAGE_SIZE,
  type MyReviewResponse,
  type RatingSummary,
  type ReviewInfo,
  type ReviewInput,
  type ReviewListResponse,
} from '@meridian/shared';
import { AppError } from '../../middleware/errors.js';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { Review, type ReviewDocument } from '../../models/review.model.js';
import { User, type UserDocument } from '../../models/user.model.js';
import { notify } from './notifications.service.js';

/**
 * Reviews. Two rules keep them honest:
 * 1. Only learners with real progress (REVIEW_MIN_PERCENT of the course) may review.
 * 2. Instructors can't review their own course.
 * The course's average rating is a ready-made copy, recalculated whenever a review changes.
 */

async function loadPublishedCourse(slug: string) {
  const course = await Course.findOne({ slug, status: 'published' });
  if (!course)
    throw new AppError(404, 'COURSE_NOT_FOUND', 'This course doesn’t exist or isn’t available.');
  return course;
}

/** Recalculates a course's rating from its reviews: correct even after deletes. */
export async function refreshCourseRating(courseId: Types.ObjectId): Promise<void> {
  const [result] = await Review.aggregate<{ avg: number; count: number }>([
    { $match: { courseId } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Course.updateOne(
    { _id: courseId },
    {
      'stats.ratingAvg': result ? Math.round(result.avg * 100) / 100 : null,
      'stats.ratingCount': result?.count ?? 0,
    },
  );
}

type Author = { _id: Types.ObjectId; name: string; avatarUrl?: string | null } | null;

function toReviewInfo(review: ReviewDocument, author: Author, viewerId?: string): ReviewInfo {
  return {
    id: review.id as string,
    rating: review.rating,
    body: review.body,
    author: { name: author?.name ?? null, avatarUrl: author?.avatarUrl ?? null },
    createdAt: review.createdAt.toISOString(),
    updatedAt: review.updatedAt.toISOString(),
    instructorReply: review.instructorReply
      ? {
          body: review.instructorReply.body,
          repliedAt: review.instructorReply.repliedAt.toISOString(),
        }
      : null,
    isMine: viewerId !== undefined && review.userId.toString() === viewerId,
  };
}

async function authorsOf(reviews: ReviewDocument[]) {
  const users = await User.find(
    { _id: trusted({ $in: reviews.map((r) => r.userId) }) },
    { name: 1, avatarUrl: 1 },
  ).lean();
  return new Map(users.map((u) => [u._id.toString(), u]));
}

export async function listReviews(
  slug: string,
  page: number,
  viewer?: UserDocument,
): Promise<ReviewListResponse> {
  const course = await loadPublishedCourse(slug);
  const pageSize = REVIEWS_PAGE_SIZE;
  const [reviews, total, counts] = await Promise.all([
    Review.find({ courseId: course._id })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize),
    Review.countDocuments({ courseId: course._id }),
    Review.aggregate<{ _id: number; count: number }>([
      { $match: { courseId: course._id } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]),
  ]);
  const authors = await authorsOf(reviews);
  const distribution: RatingSummary['distribution'] = [0, 0, 0, 0, 0];
  for (const c of counts) distribution[c._id - 1] = c.count;

  return {
    summary: {
      ratingAvg: course.stats?.ratingAvg ?? null,
      ratingCount: course.stats?.ratingCount ?? 0,
      distribution,
    },
    items: reviews.map((r) =>
      toReviewInfo(r, authors.get(r.userId.toString()) ?? null, viewer?.id as string | undefined),
    ),
    page,
    pageSize,
    total,
    canReply: Boolean(viewer && course.instructorId.equals(viewer._id)),
  };
}

export async function getMyReview(slug: string, user: UserDocument): Promise<MyReviewResponse> {
  const course = await loadPublishedCourse(slug);
  const [review, enrollment] = await Promise.all([
    Review.findOne({ courseId: course._id, userId: user._id }),
    Enrollment.findOne({ courseId: course._id, userId: user._id, status: 'active' }).lean(),
  ]);
  const progressPercent = enrollment?.percent ?? 0;
  const eligibility = course.instructorId.equals(user._id)
    ? 'is_instructor'
    : !enrollment
      ? 'not_enrolled'
      : progressPercent < REVIEW_MIN_PERCENT && !enrollment.completedAt
        ? 'needs_progress'
        : 'eligible';
  return {
    review: review ? toReviewInfo(review, user, user.id as string) : null,
    eligibility,
    progressPercent,
  };
}

export async function saveMyReview(
  slug: string,
  user: UserDocument,
  input: Required<ReviewInput>,
): Promise<ReviewInfo> {
  const course = await loadPublishedCourse(slug);
  const { eligibility } = await getMyReview(slug, user);
  if (eligibility === 'is_instructor')
    throw new AppError(403, 'OWN_COURSE', 'Instructors can’t review their own course.');
  if (eligibility === 'not_enrolled')
    throw new AppError(403, 'NOT_ENROLLED', 'Enroll in this course before reviewing it.');
  if (eligibility === 'needs_progress')
    throw new AppError(
      403,
      'NEEDS_PROGRESS',
      `Complete at least ${REVIEW_MIN_PERCENT}% of the course to leave a review.`,
    );

  // One review per person: the unique index makes a double click harmless.
  const review = await Review.findOneAndUpdate(
    { courseId: course._id, userId: user._id },
    { rating: input.rating, body: input.body },
    { upsert: true, new: true, runValidators: true },
  );
  await refreshCourseRating(course._id);
  return toReviewInfo(review, user, user.id as string);
}

export async function deleteMyReview(slug: string, user: UserDocument): Promise<void> {
  const course = await loadPublishedCourse(slug);
  const { deletedCount } = await Review.deleteOne({ courseId: course._id, userId: user._id });
  if (deletedCount) await refreshCourseRating(course._id);
}

/** The course's instructor may reply once, publicly; replying again edits the reply. */
export async function replyToReview(
  reviewId: string,
  user: UserDocument,
  body: string | null,
): Promise<ReviewInfo> {
  const review = isValidObjectId(reviewId) ? await Review.findById(reviewId) : null;
  const course = review
    ? await Course.findById(review.courseId, { instructorId: 1, slug: 1, title: 1 })
    : null;
  if (!review || !course)
    throw new AppError(404, 'REVIEW_NOT_FOUND', 'This review doesn’t exist any more.');
  if (!course.instructorId.equals(user._id))
    throw new AppError(403, 'FORBIDDEN', 'Only the course’s instructor can reply to its reviews.');

  const isFirstReply = !review.instructorReply;
  review.set('instructorReply', body ? { body, repliedAt: new Date() } : null);
  await review.save();

  if (body && isFirstReply) {
    await notify(review.userId, 'review_replied', {
      title: `${user.name} replied to your review`,
      body: course.title,
      link: `/courses/${course.slug}#reviews`,
    });
  }
  const author = await User.findById(review.userId, { name: 1, avatarUrl: 1 }).lean();
  return toReviewInfo(review, author, user.id as string);
}

/** Used when a purchase is refunded: a review needs a real, kept enrollment behind it. */
export async function removeReviewFor(userId: Types.ObjectId, courseId: Types.ObjectId) {
  const { deletedCount } = await Review.deleteOne({ userId, courseId });
  if (deletedCount) await refreshCourseRating(courseId);
}

/** Account deletion: remove the person's reviews and correct every affected course rating. */
export async function deleteReviewsByUser(userId: string): Promise<void> {
  const reviews = await Review.find({ userId }, { courseId: 1 }).lean();
  await Review.deleteMany({ userId });
  for (const r of reviews) await refreshCourseRating(r.courseId);
}
