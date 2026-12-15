import { isValidObjectId, trusted } from 'mongoose';
import type { WishlistResponse } from '@meridian/shared';
import { AppError } from '../../middleware/errors.js';
import { Course } from '../../models/course.model.js';
import { WishlistItem } from '../../models/wishlist-item.model.js';
import { populate, toSummary, type PopulatedCourse } from '../catalog/catalog.service.js';

/** Saved-for-later courses. Adding or removing twice is harmless (idempotent). */

export async function getWishlist(userId: string): Promise<WishlistResponse> {
  const items = await WishlistItem.find({ userId }).sort({ createdAt: -1 }).lean();
  const courses = await Course.find({
    _id: trusted({ $in: items.map((i) => i.courseId) }),
    status: 'published', // a course that was taken down quietly drops off the list
  })
    .populate(populate)
    .lean<PopulatedCourse[]>();
  const byId = new Map(courses.map((c) => [c._id.toString(), c]));
  return {
    courses: items.flatMap((i) => {
      const course = byId.get(i.courseId.toString());
      return course ? [toSummary(course)] : [];
    }),
  };
}

export async function addToWishlist(userId: string, courseId: string): Promise<void> {
  const exists =
    isValidObjectId(courseId) &&
    (await Course.exists({ _id: courseId, status: 'published' })) !== null;
  if (!exists)
    throw new AppError(404, 'COURSE_NOT_FOUND', 'This course doesn’t exist or isn’t available.');
  await WishlistItem.updateOne(
    { userId, courseId },
    { $setOnInsert: { userId, courseId } },
    { upsert: true },
  );
}

export async function removeFromWishlist(userId: string, courseId: string): Promise<void> {
  if (!isValidObjectId(courseId)) return;
  await WishlistItem.deleteOne({ userId, courseId });
}
