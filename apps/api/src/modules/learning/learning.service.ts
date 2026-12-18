import { isValidObjectId, trusted, type Types } from 'mongoose';
import type {
  CategoryColor,
  CompleteLessonResponse,
  EnrollmentInfo,
  LearningStats,
  LessonType,
  MyCourse,
  NoteInfo,
  PlayerLessonResponse,
  PlayerOutlineResponse,
  QuizResult,
  QuizSubmission,
  YoutubeLicense,
} from '@meridian/shared';
import { computeStreaks, dayKey } from '../../lib/time-zone.js';
import { AppError } from '../../middleware/errors.js';
import { Category } from '../../models/category.model.js';
import { Course } from '../../models/course.model.js';
import { Enrollment, type EnrollmentDocument } from '../../models/enrollment.model.js';
import { LearningDay } from '../../models/learning-day.model.js';
import { LessonProgress } from '../../models/lesson-progress.model.js';
import { Lesson } from '../../models/lesson.model.js';
import { Note } from '../../models/note.model.js';
import { QuizAttempt } from '../../models/quiz-attempt.model.js';
import { User, type UserDocument } from '../../models/user.model.js';
import { issueCertificate } from '../certificates/certificates.service.js';
import { populate, toSummary, type PopulatedCourse } from '../catalog/catalog.service.js';

/**
 * The rules of learning: who may open which lesson, how progress is counted, how quizzes are
 * graded. Everything that matters is decided HERE, on the server; the website only displays it.
 */

const notFoundLesson = () => new AppError(404, 'LESSON_NOT_FOUND', 'This lesson doesn’t exist.');
const notEnrolled = () =>
  new AppError(403, 'NOT_ENROLLED', 'Enroll in this course to open this lesson. It’s free.');

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function loadPublishedCourse(slug: string) {
  const course = await Course.findOne({ slug, status: 'published' });
  if (!course)
    throw new AppError(404, 'COURSE_NOT_FOUND', 'This course doesn’t exist or isn’t available.');
  return course;
}

/** Lesson ids in curriculum order. */
function orderedLessonIds(course: { sections: { lessonIds: Types.ObjectId[] }[] }): string[] {
  return course.sections.flatMap((s) => s.lessonIds.map((id) => id.toString()));
}

/**
 * The learner's progress, measured against the course's lessons as they are NOW.
 * The stored percent and lesson list can go stale (an instructor adds or removes a lesson
 * after the learner finished some), so they are never trusted as they are: completed
 * lessons that no longer exist are left out, and the percent is worked out again.
 */
function toEnrollmentInfo(
  e: Pick<EnrollmentDocument, 'createdAt' | 'completedLessonIds' | 'lastLessonId' | 'completedAt'>,
  order: string[],
): EnrollmentInfo {
  const inCourse = new Set(order);
  const completed = e.completedLessonIds
    .map((id) => id.toString())
    .filter((id) => inCourse.has(id));
  const last = e.lastLessonId?.toString() ?? null;
  return {
    enrolledAt: e.createdAt.toISOString(),
    completedLessonIds: completed,
    percent: order.length ? Math.round((completed.length / order.length) * 100) : 0,
    lastLessonId: last && inCourse.has(last) ? last : null,
    completedAt: e.completedAt?.toISOString() ?? null,
  };
}

async function findActiveEnrollment(userId: string | undefined, courseId: Types.ObjectId) {
  if (!userId) return null;
  return Enrollment.findOne({ userId, courseId, status: 'active' });
}

/** Records learning activity for the learner's current calendar day (used for streaks). */
async function recordActivity(
  userId: string,
  timeZone: string,
  minutes: number,
  lessonsCompleted: number,
) {
  await LearningDay.updateOne(
    { userId, day: dayKey(new Date(), timeZone) },
    { $inc: { minutes, lessonsCompleted } },
    { upsert: true },
  );
}

// ─── Enrolling ───────────────────────────────────────────────────────────────

export async function enroll(userId: string, slug: string): Promise<EnrollmentInfo> {
  const course = await loadPublishedCourse(slug);
  if (course.priceCents > 0) {
    // Paid courses need a completed payment first (payments arrive in Phase 5).
    throw new AppError(
      402,
      'PAYMENT_REQUIRED',
      'This course needs to be purchased before you can start.',
    );
  }
  // "Upsert": create the enrollment if it doesn't exist; if it does, change nothing.
  const result = await Enrollment.findOneAndUpdate(
    { userId, courseId: course._id },
    { $setOnInsert: { userId, courseId: course._id, source: 'free' } },
    { upsert: true, new: true, includeResultMetadata: true },
  );
  const created = !result.lastErrorObject?.updatedExisting;
  if (created)
    await Course.updateOne({ _id: course._id }, { $inc: { 'stats.enrollmentCount': 1 } });
  return toEnrollmentInfo(result.value!, orderedLessonIds(course));
}

// ─── The player ──────────────────────────────────────────────────────────────

/**
 * Finds a course that this viewer may open in the player: any published course, or, for
 * its own instructor and for admins, a course that isn't published yet (to check it).
 */
async function loadViewableCourse(slug: string, user?: UserDocument) {
  const course = await Course.findOne({ slug });
  const staff = Boolean(
    user && course && (course.instructorId.equals(user._id) || user.roles.includes('admin')),
  );
  if (!course || (course.status !== 'published' && !staff)) {
    throw new AppError(404, 'COURSE_NOT_FOUND', 'This course doesn’t exist or isn’t available.');
  }
  return { course, staff };
}

export async function getPlayerOutline(
  slug: string,
  user?: UserDocument,
): Promise<PlayerOutlineResponse> {
  const { course, staff } = await loadViewableCourse(slug, user);
  const [lessons, category, instructor, enrollment] = await Promise.all([
    Lesson.find(
      { courseId: course._id },
      { title: 1, type: 1, durationSec: 1, isPreview: 1 },
    ).lean(),
    Category.findById(course.categoryId).lean(),
    User.findById(course.instructorId, { name: 1 }).lean(),
    user ? Enrollment.findOne({ userId: user._id, courseId: course._id, status: 'active' }) : null,
  ]);
  const byId = new Map(lessons.map((l) => [l._id.toString(), l]));
  const sections = course.sections.map((section) => {
    const sectionLessons = section.lessonIds
      .map((id) => byId.get(id.toString()))
      .filter((l) => l !== undefined)
      .map((l) => ({
        id: l._id.toString(),
        title: l.title,
        type: l.type as LessonType,
        durationSec: l.durationSec,
        isPreview: l.isPreview,
      }));
    return {
      id: (section as unknown as { _id: Types.ObjectId })._id.toString(),
      title: section.title,
      durationSec: sectionLessons.reduce((sum, l) => sum + l.durationSec, 0),
      lessons: sectionLessons,
    };
  });
  return {
    course: {
      id: course.id as string,
      slug: course.slug,
      title: course.title,
      category: {
        slug: category?.slug ?? '',
        name: category?.name ?? '',
        color: (category?.color ?? 'slate') as CategoryColor,
      },
      instructorName: instructor?.name ?? '',
      lessonCount: sections.reduce((n, s) => n + s.lessons.length, 0),
      sections,
    },
    enrollment: enrollment ? toEnrollmentInfo(enrollment, orderedLessonIds(course)) : null,
    isStaff: staff,
    status: course.status as PlayerOutlineResponse['status'],
  };
}

async function loadLessonInCourse(
  slug: string,
  lessonId: string,
  withAnswers = false,
  user?: UserDocument,
) {
  if (!isValidObjectId(lessonId)) throw notFoundLesson();
  const { course, staff } = await loadViewableCourse(slug, user);
  // The lesson must belong to THIS course and be part of its curriculum.
  if (!orderedLessonIds(course).includes(lessonId)) throw notFoundLesson();
  const query = Lesson.findOne({ _id: lessonId, courseId: course._id });
  if (withAnswers) query.select('+quiz.questions.correctOptionIds');
  const lesson = await query;
  if (!lesson) throw notFoundLesson();
  return { course, lesson, staff };
}

/** Decides how this viewer may see this lesson, or refuses. */
async function accessFor(
  user: UserDocument | undefined,
  course: { _id: Types.ObjectId },
  lesson: { isPreview: boolean },
  staff: boolean,
) {
  const enrollment = await findActiveEnrollment(user?.id as string | undefined, course._id);
  if (enrollment) return { access: 'enrolled' as const, enrollment };
  if (staff) return { access: 'staff' as const, enrollment: null };
  if (lesson.isPreview) return { access: 'preview' as const, enrollment: null };
  throw notEnrolled();
}

export async function getLesson(
  slug: string,
  lessonId: string,
  user?: UserDocument,
): Promise<PlayerLessonResponse> {
  const { course, lesson, staff } = await loadLessonInCourse(slug, lessonId, false, user);
  const { access, enrollment } = await accessFor(user, course, lesson, staff);
  const userId = user?.id as string | undefined;

  const [best, position] = enrollment
    ? await Promise.all([
        QuizAttempt.findOne({ userId, lessonId: lesson._id }).sort({ scorePercent: -1 }).lean(),
        lesson.type === 'video'
          ? LessonProgress.findOne({ userId, lessonId: lesson._id }).lean()
          : null,
      ])
    : [null, null];

  return {
    lesson: {
      id: lesson.id as string,
      title: lesson.title,
      type: lesson.type as LessonType,
      durationSec: lesson.durationSec,
      isPreview: lesson.isPreview,
      article: lesson.type === 'article' ? { body: lesson.article?.body ?? '' } : null,
      quiz:
        lesson.type === 'quiz'
          ? {
              passPercent: lesson.quiz?.passPercent ?? 70,
              questions: (lesson.quiz?.questions ?? []).map((q) => ({
                id: q._id.toString(),
                prompt: q.prompt,
                kind: q.kind as 'single' | 'multiple',
                options: q.options.map((o) => ({ id: o._id.toString(), text: o.text })),
              })),
            }
          : null,
      video:
        lesson.type === 'video'
          ? {
              available: Boolean(lesson.video?.fileKey || lesson.video?.youtube),
              youtube: lesson.video?.youtube
                ? {
                    videoId: lesson.video.youtube.videoId,
                    title: lesson.video.youtube.title,
                    channel: lesson.video.youtube.channel,
                    channelUrl: lesson.video.youtube.channelUrl,
                    license: lesson.video.youtube.license as YoutubeLicense,
                  }
                : null,
              captions: (lesson.video?.captions ?? []).map((c, index) => ({
                index,
                language: c.language ?? '',
                label: c.label ?? '',
              })),
              transcript: lesson.video?.transcript ?? '',
            }
          : null,
    },
    access,
    completed: Boolean(enrollment?.completedLessonIds.some((id) => id.toString() === lessonId)),
    bestScore: best?.scorePercent ?? null,
    positionSec: position?.positionSec ?? null,
  };
}

/** The video's storage key, after the same access check as the lesson itself. */
export async function getVideoKey(
  slug: string,
  lessonId: string,
  user?: UserDocument,
): Promise<string> {
  const { course, lesson, staff } = await loadLessonInCourse(slug, lessonId, false, user);
  await accessFor(user, course, lesson, staff);
  if (!lesson.video?.fileKey)
    throw new AppError(404, 'VIDEO_NOT_FOUND', 'This lesson has no video yet.');
  return lesson.video.fileKey;
}

export async function getCaptionKey(
  slug: string,
  lessonId: string,
  index: number,
  user?: UserDocument,
): Promise<string> {
  const { course, lesson, staff } = await loadLessonInCourse(slug, lessonId, false, user);
  await accessFor(user, course, lesson, staff);
  const caption = lesson.video?.captions?.[index];
  if (!caption?.fileKey)
    throw new AppError(404, 'CAPTION_NOT_FOUND', 'These captions don’t exist.');
  return caption.fileKey;
}

/** Saves where a learner is in a video (called every few seconds while watching). */
export async function saveVideoPosition(
  userId: string,
  slug: string,
  lessonId: string,
  positionSec: number,
) {
  const { course, lesson } = await loadLessonInCourse(slug, lessonId);
  if (!(await findActiveEnrollment(userId, course._id))) throw notEnrolled();
  await LessonProgress.updateOne(
    { userId, lessonId: lesson._id },
    {
      $set: {
        positionSec: Math.min(positionSec, lesson.durationSec || positionSec),
        courseId: course._id,
      },
    },
    { upsert: true },
  );
}

/** Remembers the lesson the learner opened last, for "Continue where you left off". */
export async function markVisited(userId: string, slug: string, lessonId: string): Promise<void> {
  const { course } = await loadLessonInCourse(slug, lessonId);
  const result = await Enrollment.updateOne(
    { userId, courseId: course._id, status: 'active' },
    { lastLessonId: lessonId, lastAccessedAt: new Date() },
  );
  if (result.matchedCount === 0) throw notEnrolled();
}

// ─── Progress ────────────────────────────────────────────────────────────────

async function completeLessonInternal(
  userId: string,
  timeZone: string,
  course: { _id: Types.ObjectId; sections: { lessonIds: Types.ObjectId[] }[] },
  lesson: { _id: Types.ObjectId; durationSec: number },
): Promise<CompleteLessonResponse> {
  const lessonIds = orderedLessonIds(course);
  // Atomic: "add this lesson to the completed list, if it isn't there yet".
  const before = await Enrollment.findOneAndUpdate(
    { userId, courseId: course._id, status: 'active' },
    {
      $addToSet: { completedLessonIds: lesson._id },
      lastLessonId: lesson._id,
      lastAccessedAt: new Date(),
    },
  );
  if (!before) throw notEnrolled();
  const newlyCompleted = !before.completedLessonIds.some((id) => id.equals(lesson._id));

  const enrollment = (await Enrollment.findById(before._id))!;
  const done = new Set(enrollment.completedLessonIds.map((id) => id.toString()));
  const doneInCourse = lessonIds.filter((id) => done.has(id)).length;
  const percent = lessonIds.length ? Math.round((doneInCourse / lessonIds.length) * 100) : 0;
  const courseJustCompleted = percent === 100 && !enrollment.completedAt;

  enrollment.percent = percent;
  if (courseJustCompleted) enrollment.completedAt = new Date();
  await enrollment.save();

  if (newlyCompleted)
    await recordActivity(userId, timeZone, Math.round(lesson.durationSec / 60), 1);
  // The moment the course is complete, the certificate is issued (once; repeats return it).
  const certificateCode = enrollment.completedAt
    ? await issueCertificate(userId, course._id)
    : null;
  return {
    progress: toEnrollmentInfo(enrollment, lessonIds),
    courseJustCompleted,
    certificateCode,
  };
}

/** Marks an article as done. Quizzes are completed by passing them (see submitQuiz). */
export async function completeLesson(
  userId: string,
  timeZone: string,
  slug: string,
  lessonId: string,
) {
  const { course, lesson } = await loadLessonInCourse(slug, lessonId);
  if (lesson.type === 'quiz') {
    throw new AppError(400, 'QUIZ_NOT_PASSED', 'Pass the quiz to complete this lesson.');
  }
  return completeLessonInternal(userId, timeZone, course, lesson);
}

// ─── Quizzes ─────────────────────────────────────────────────────────────────

/**
 * Grades a quiz on the server. The correct answers are loaded only here, and revealed only
 * after an attempt, together with an explanation for every question.
 */
export async function submitQuiz(
  user: UserDocument | undefined,
  timeZone: string,
  slug: string,
  lessonId: string,
  submission: QuizSubmission,
): Promise<QuizResult> {
  const { course, lesson, staff } = await loadLessonInCourse(slug, lessonId, true, user);
  if (lesson.type !== 'quiz' || !lesson.quiz)
    throw new AppError(400, 'NOT_A_QUIZ', 'This lesson is not a quiz.');
  // Enrolled learners' attempts are saved; previews and staff checks are graded but not saved.
  const { enrollment } = await accessFor(user, course, lesson, staff);
  const userId = user?.id as string | undefined;

  const answersByQuestion = new Map(
    submission.answers.map((a) => [a.questionId, new Set(a.optionIds)]),
  );
  const results = lesson.quiz.questions.map((q) => {
    const correctIds = q.correctOptionIds.map((id) => id.toString());
    const chosen = answersByQuestion.get(q._id.toString()) ?? new Set<string>();
    // Correct only if exactly the right options were chosen: no more, no fewer.
    const correct = chosen.size === correctIds.length && correctIds.every((id) => chosen.has(id));
    return {
      questionId: q._id.toString(),
      correct,
      correctOptionIds: correctIds,
      explanation: q.explanation,
    };
  });

  const total = results.length;
  const correctCount = results.filter((r) => r.correct).length;
  const scorePercent = total ? Math.round((correctCount / total) * 100) : 0;
  const passPercent = lesson.quiz.passPercent;
  const passed = scorePercent >= passPercent;

  let progress: EnrollmentInfo | null = null;
  let courseJustCompleted = false;
  let certificateCode: string | null = null;
  if (enrollment && userId) {
    await QuizAttempt.create({
      userId,
      courseId: course._id,
      lessonId: lesson._id,
      answers: submission.answers,
      correctCount,
      total,
      scorePercent,
      passed,
    });
    if (passed) {
      const outcome = await completeLessonInternal(userId, timeZone, course, lesson);
      progress = outcome.progress;
      courseJustCompleted = outcome.courseJustCompleted;
      certificateCode = outcome.certificateCode;
    } else {
      await recordActivity(userId, timeZone, 0, 0); // practicing counts for the streak
      progress = toEnrollmentInfo(
        (await Enrollment.findById(enrollment._id))!,
        orderedLessonIds(course),
      );
    }
  }

  return {
    scorePercent,
    correctCount,
    total,
    passed,
    passPercent,
    results,
    progress,
    courseJustCompleted,
    certificateCode,
  };
}

// ─── Notes ───────────────────────────────────────────────────────────────────

function toNoteInfo(n: {
  _id: Types.ObjectId;
  lessonId: Types.ObjectId;
  body: string;
  createdAt: Date;
  updatedAt: Date;
}): NoteInfo {
  return {
    id: n._id.toString(),
    lessonId: n.lessonId.toString(),
    body: n.body,
    createdAt: n.createdAt.toISOString(),
    updatedAt: n.updatedAt.toISOString(),
  };
}

async function requireEnrolledLesson(userId: string, slug: string, lessonId: string) {
  const { course, lesson } = await loadLessonInCourse(slug, lessonId);
  if (!(await findActiveEnrollment(userId, course._id))) throw notEnrolled();
  return { course, lesson };
}

export async function listNotes(
  userId: string,
  slug: string,
  lessonId: string,
): Promise<NoteInfo[]> {
  const { lesson } = await requireEnrolledLesson(userId, slug, lessonId);
  const notes = await Note.find({ userId, lessonId: lesson._id }).sort({ createdAt: 1 }).lean();
  return notes.map(toNoteInfo);
}

export async function addNote(
  userId: string,
  slug: string,
  lessonId: string,
  body: string,
): Promise<NoteInfo> {
  const { course, lesson } = await requireEnrolledLesson(userId, slug, lessonId);
  const count = await Note.countDocuments({ userId, lessonId: lesson._id });
  if (count >= 100)
    throw new AppError(400, 'TOO_MANY_NOTES', 'You can keep up to 100 notes per lesson.');
  const note = await Note.create({ userId, courseId: course._id, lessonId: lesson._id, body });
  return toNoteInfo(note);
}

export async function updateNote(userId: string, noteId: string, body: string): Promise<NoteInfo> {
  if (!isValidObjectId(noteId))
    throw new AppError(404, 'NOTE_NOT_FOUND', 'This note no longer exists.');
  // The userId condition means people can only ever change their OWN notes.
  const note = await Note.findOneAndUpdate({ _id: noteId, userId }, { body }, { new: true });
  if (!note) throw new AppError(404, 'NOTE_NOT_FOUND', 'This note no longer exists.');
  return toNoteInfo(note);
}

export async function deleteNote(userId: string, noteId: string): Promise<void> {
  if (!isValidObjectId(noteId))
    throw new AppError(404, 'NOTE_NOT_FOUND', 'This note no longer exists.');
  const result = await Note.deleteOne({ _id: noteId, userId });
  if (result.deletedCount === 0)
    throw new AppError(404, 'NOTE_NOT_FOUND', 'This note no longer exists.');
}

// ─── My Learning ─────────────────────────────────────────────────────────────

/** Where "Continue" goes: the last lesson if unfinished, otherwise the next unfinished one. */
function nextLessonId(order: string[], done: Set<string>, last: string | null): string | null {
  if (last && order.includes(last) && !done.has(last)) return last;
  const start = last ? order.indexOf(last) + 1 : 0;
  const after = order.slice(Math.max(0, start)).find((id) => !done.has(id));
  return after ?? order.find((id) => !done.has(id)) ?? null;
}

export async function listMyCourses(userId: string): Promise<MyCourse[]> {
  const enrollments = await Enrollment.find({ userId, status: 'active' }).sort({
    lastAccessedAt: -1,
  });
  if (enrollments.length === 0) return [];

  const courses = await Course.find({ _id: trusted({ $in: enrollments.map((e) => e.courseId) }) })
    .populate(populate)
    .lean<PopulatedCourse[]>();
  const courseById = new Map(courses.map((c) => [c._id.toString(), c]));

  const allLessonIds = courses.flatMap((c) => orderedLessonIds(c as never));
  const lessons = await Lesson.find(
    { _id: trusted({ $in: allLessonIds }) },
    { title: 1, type: 1 },
  ).lean();
  const lessonById = new Map(lessons.map((l) => [l._id.toString(), l]));

  return enrollments.flatMap((e) => {
    const course = courseById.get(e.courseId.toString());
    if (!course || course.status !== 'published') return [];
    const order = orderedLessonIds(course as never);
    const done = new Set(e.completedLessonIds.map((id) => id.toString()));
    const nextId = nextLessonId(order, done, e.lastLessonId?.toString() ?? null);
    const next = nextId ? lessonById.get(nextId) : undefined;
    // Count against the course's lessons as they are NOW: the stored percent goes stale
    // when lessons are added or replaced after the learner finished some.
    const completedLessonCount = order.filter((id) => done.has(id)).length;
    return [
      {
        course: toSummary(course),
        enrollment: toEnrollmentInfo(e as never, order),
        completedLessonCount,
        nextLesson: next ? { id: nextId!, title: next.title, type: next.type as LessonType } : null,
        lastAccessedAt: e.lastAccessedAt.toISOString(),
      },
    ];
  });
}

export async function getLearningStats(userId: string, timeZone: string): Promise<LearningStats> {
  const [days, enrollments] = await Promise.all([
    LearningDay.find({ userId }).sort({ day: -1 }).limit(1000).lean(),
    Enrollment.find(
      { userId, status: 'active' },
      { completedAt: 1, completedLessonIds: 1, courseId: 1 },
    ).lean(),
  ]);
  // Only lessons that still exist count (see toEnrollmentInfo for why).
  const courses = await Course.find(
    { _id: trusted({ $in: enrollments.map((e) => e.courseId) }) },
    { sections: 1 },
  ).lean();
  const lessonsByCourse = new Map(
    courses.map((c) => [c._id.toString(), new Set(orderedLessonIds(c as never))]),
  );
  const today = dayKey(new Date(), timeZone);
  const { current, longest } = computeStreaks(
    days.map((d) => d.day),
    today,
  );
  return {
    streakDays: current,
    longestStreak: longest,
    activeToday: days[0]?.day === today,
    minutesLearned: days.reduce((sum, d) => sum + (d.minutes ?? 0), 0),
    lessonsCompleted: enrollments.reduce((sum, e) => {
      const current = lessonsByCourse.get(e.courseId.toString());
      return sum + e.completedLessonIds.filter((id) => current?.has(id.toString())).length;
    }, 0),
    coursesCompleted: enrollments.filter((e) => e.completedAt).length,
    coursesInProgress: enrollments.filter((e) => !e.completedAt).length,
  };
}

// ─── Account deletion ────────────────────────────────────────────────────────

/** Removes everything learning-related that belongs to a user (called when an account is deleted). */
export async function deleteLearningData(userId: string): Promise<void> {
  const enrollments = await Enrollment.find({ userId }, { courseId: 1 }).lean();
  for (const e of enrollments) {
    await Course.updateOne({ _id: e.courseId }, { $inc: { 'stats.enrollmentCount': -1 } });
  }
  await Promise.all([
    Enrollment.deleteMany({ userId }),
    QuizAttempt.deleteMany({ userId }),
    Note.deleteMany({ userId }),
    LearningDay.deleteMany({ userId }),
    LessonProgress.deleteMany({ userId }),
  ]);
}
