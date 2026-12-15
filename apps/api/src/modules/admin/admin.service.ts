import { isValidObjectId } from 'mongoose';
import type { CategoryColor, CourseStatus, ReviewQueueItem } from '@meridian/shared';
import { notify } from '../community/notifications.service.js';
import { AppError } from '../../middleware/errors.js';
import { Course } from '../../models/course.model.js';

/**
 * The review queue: admins check new courses before they become public
 * (draft → in_review → published, or → rejected with a note the instructor can act on).
 */
interface PopulatedReviewCourse {
  _id: { toString(): string };
  slug: string;
  title: string;
  status: string;
  reviewNote: string;
  coverImageUrl: string | null;
  updatedAt: Date;
  publishedAt: Date | null;
  submittedAt: Date | null;
  stats?: { lessonCount?: number; totalDurationSec?: number; enrollmentCount?: number } | null;
  categoryId: { slug: string; name: string; color: CategoryColor };
  instructorId: { _id: { toString(): string }; name: string };
}

export async function listReviewQueue(): Promise<ReviewQueueItem[]> {
  const courses = await Course.find({ status: 'in_review' })
    .sort({ submittedAt: 1 }) // oldest first: first come, first served
    .populate([
      { path: 'categoryId', select: 'slug name color' },
      { path: 'instructorId', select: 'name' },
    ])
    .lean<PopulatedReviewCourse[]>();
  return courses.map((c) => ({
    id: c._id.toString(),
    slug: c.slug,
    title: c.title,
    status: c.status as CourseStatus,
    reviewNote: c.reviewNote,
    category: { slug: c.categoryId.slug, name: c.categoryId.name, color: c.categoryId.color },
    lessonCount: c.stats?.lessonCount ?? 0,
    totalDurationSec: c.stats?.totalDurationSec ?? 0,
    enrollmentCount: c.stats?.enrollmentCount ?? 0,
    coverImageUrl: c.coverImageUrl ?? null,
    updatedAt: c.updatedAt.toISOString(),
    publishedAt: c.publishedAt?.toISOString() ?? null,
    instructor: { id: c.instructorId._id.toString(), name: c.instructorId.name },
    submittedAt: (c.submittedAt ?? c.updatedAt).toISOString(),
  }));
}

async function loadInReview(courseId: string) {
  const course = isValidObjectId(courseId) ? await Course.findById(courseId) : null;
  if (!course) throw new AppError(404, 'COURSE_NOT_FOUND', 'This course doesn’t exist.');
  if (course.status !== 'in_review') {
    throw new AppError(400, 'NOT_IN_REVIEW', 'This course isn’t waiting for review.');
  }
  return course;
}

export async function approveCourse(courseId: string): Promise<void> {
  const course = await loadInReview(courseId);
  course.status = 'published';
  course.publishedAt ??= new Date();
  course.reviewNote = '';
  await course.save();
  await notify(course.instructorId, 'course_approved', {
    title: `“${course.title}” is live`,
    body: 'Your course was approved and learners can now find it.',
    link: `/courses/${course.slug}`,
  });
}

export async function rejectCourse(courseId: string, note: string): Promise<void> {
  const course = await loadInReview(courseId);
  course.status = 'rejected';
  course.reviewNote = note;
  await course.save();
  await notify(course.instructorId, 'course_rejected', {
    title: `“${course.title}” needs changes`,
    body: note,
    link: `/studio/courses/${course.id as string}/publish`,
  });
}
