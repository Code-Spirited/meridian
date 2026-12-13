import { trusted, type Types } from 'mongoose';
import { Course } from '../../models/course.model.js';
import { Lesson } from '../../models/lesson.model.js';

/**
 * Recalculates a course's ready-made numbers (lesson count, total length) from its lessons.
 * Called whenever lessons change, so catalog cards never have to add them up on the fly.
 */
export async function recomputeCourseStats(courseId: Types.ObjectId | string): Promise<void> {
  const course = await Course.findById(courseId);
  if (!course) return;
  const lessonIds = course.sections.flatMap((s) => s.lessonIds);
  // trusted(): this $in operator is written by us, not sent by a user (see Phase 1 lesson §9).
  const lessons = await Lesson.find(
    { _id: trusted({ $in: lessonIds }) },
    { durationSec: 1 },
  ).lean();
  course.set('stats.lessonCount', lessons.length);
  course.set(
    'stats.totalDurationSec',
    lessons.reduce((sum, l) => sum + (l.durationSec ?? 0), 0),
  );
  await course.save();
}
