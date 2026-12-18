import { isValidObjectId, trusted, Types } from 'mongoose';
import {
  PLATFORM_CURRENCY,
  readingTimeSec,
  type ChecklistItem,
  type CourseStatus,
  type CreateCourseInput,
  type CategoryColor,
  type CourseLevel,
  type LessonType,
  type MoveDirection,
  type StudioCourse,
  type StudioCourseSummary,
  type StudioLesson,
  type StudioLessonOutline,
  type UpdateCourseInput,
  type UpdateLessonInput,
  parseYouTubeId,
  type YoutubeInput,
  type YoutubeLicense,
} from '@meridian/shared';
import { assertCaptionFile, assertVideoFile, processImage } from '../../lib/file-checks.js';
import {
  deleteFile,
  fileSize,
  keyFromPublicUrl,
  moveIntoStorage,
  newKey,
  publicUrl,
  saveBuffer,
} from '../../lib/storage.js';
import { lookUpYouTubeVideo } from '../../lib/youtube.js';
import { AppError } from '../../middleware/errors.js';
import { Category } from '../../models/category.model.js';
import { Course, type CourseDocument } from '../../models/course.model.js';
import { Lesson } from '../../models/lesson.model.js';
import type { UserDocument } from '../../models/user.model.js';
import { recomputeCourseStats } from '../catalog/course-stats.js';

/**
 * The Instructor Studio's rules. Every function first checks OWNERSHIP: an instructor can
 * only see and change their own courses (admins can open any). A course that isn't yours
 * answers "not found", which reveals nothing about whether it exists.
 */

const SECONDS_PER_QUIZ_QUESTION = 45;
const MAX_CAPTIONS = 10;

type LessonDoc = InstanceType<typeof Lesson>;
const courseNotFound = () => new AppError(404, 'COURSE_NOT_FOUND', 'This course doesn’t exist.');
const lessonNotFound = () => new AppError(404, 'LESSON_NOT_FOUND', 'This lesson doesn’t exist.');

const isAdmin = (user: UserDocument) => user.roles.includes('admin');

export async function loadOwnedCourse(
  user: UserDocument,
  courseId: string,
): Promise<CourseDocument> {
  if (!isValidObjectId(courseId)) throw courseNotFound();
  const course = await Course.findById(courseId);
  if (!course || (!course.instructorId.equals(user._id) && !isAdmin(user))) throw courseNotFound();
  return course;
}

async function loadOwnedLesson(user: UserDocument, lessonId: string) {
  if (!isValidObjectId(lessonId)) throw lessonNotFound();
  const lesson = await Lesson.findById(lessonId).select('+quiz.questions.correctOptionIds');
  if (!lesson) throw lessonNotFound();
  const course = await loadOwnedCourse(user, lesson.courseId.toString()).catch(() => {
    throw lessonNotFound();
  });
  return { course, lesson };
}

// ─── Shaping data for the Studio ─────────────────────────────────────────────

/** Why a lesson isn't ready yet, in plain words, or null when it is. */
export function lessonProblem(
  lesson:
    | LessonDoc
    | {
        type: string;
        article?: { body?: string } | null;
        quiz?: { questions?: unknown[] } | null;
        video?: { fileKey?: string | null; youtube?: { license: string } | null } | null;
      },
  /** The course's price: someone else's YouTube video may only appear in a free course. */
  coursePriceCents = 0,
): string | null {
  if (lesson.type === 'article' && !(lesson.article?.body ?? '').trim()) return 'No text yet';
  if (lesson.type === 'quiz' && (lesson.quiz?.questions?.length ?? 0) === 0)
    return 'No questions yet';
  if (lesson.type === 'video' && !lesson.video?.fileKey && !lesson.video?.youtube)
    return 'No video yet';
  if (
    lesson.type === 'video' &&
    lesson.video?.youtube?.license === 'standard' &&
    coursePriceCents > 0
  )
    return 'Paid courses can only use your own or Creative Commons videos';
  return null;
}

async function categoryOf(categoryId: Types.ObjectId) {
  const category = await Category.findById(categoryId).lean();
  return {
    slug: category?.slug ?? '',
    name: category?.name ?? 'Unknown',
    color: (category?.color ?? 'slate') as CategoryColor,
  };
}

async function toSummary(course: CourseDocument): Promise<StudioCourseSummary> {
  return {
    id: course.id as string,
    slug: course.slug,
    title: course.title,
    status: course.status as CourseStatus,
    reviewNote: course.reviewNote,
    category: await categoryOf(course.categoryId),
    lessonCount: course.stats?.lessonCount ?? 0,
    totalDurationSec: course.stats?.totalDurationSec ?? 0,
    enrollmentCount: course.stats?.enrollmentCount ?? 0,
    coverImageUrl: course.coverImageUrl ?? null,
    updatedAt: course.updatedAt.toISOString(),
    publishedAt: course.publishedAt?.toISOString() ?? null,
  };
}

/** The "ready to submit?" checklist, shown to the instructor and enforced on submit. */
export function buildChecklist(course: CourseDocument, lessons: LessonDoc[]): ChecklistItem[] {
  const inCurriculum = new Set(
    course.sections.flatMap((s) => s.lessonIds.map((id) => id.toString())),
  );
  const used = lessons.filter((l) => inCurriculum.has(l.id as string));
  return [
    {
      id: 'subtitle',
      label: 'A subtitle that says what learners get',
      ok: course.subtitle.trim().length >= 10,
    },
    {
      id: 'description',
      label: 'A description of at least 100 characters',
      ok: course.description.trim().length >= 100,
    },
    { id: 'outcomes', label: 'At least 2 learning outcomes', ok: course.outcomes.length >= 2 },
    { id: 'lessons', label: 'At least 3 lessons', ok: used.length >= 3 },
    {
      id: 'ready',
      label: 'Every lesson has its content',
      ok: used.length > 0 && used.every((l) => !lessonProblem(l, course.priceCents)),
    },
    { id: 'preview', label: 'At least one free preview lesson', ok: used.some((l) => l.isPreview) },
  ];
}

export async function getStudioCourse(user: UserDocument, courseId: string): Promise<StudioCourse> {
  const course = await loadOwnedCourse(user, courseId);
  const lessons = await Lesson.find({ courseId: course._id });
  const byId = new Map(lessons.map((l) => [l.id as string, l]));
  await course.populate<{ instructorId: UserDocument }>('instructorId', 'name');
  const instructor = course.instructorId as unknown as UserDocument;

  return {
    ...(await toSummary(course)),
    subtitle: course.subtitle,
    priceCents: course.priceCents,
    currency: course.currency,
    description: course.description,
    level: course.level as CourseLevel,
    tags: course.tags,
    outcomes: course.outcomes,
    requirements: course.requirements,
    audience: course.audience,
    instructor: { id: instructor.id as string, name: instructor.name },
    sections: course.sections.map((section) => ({
      id: (section as unknown as { _id: Types.ObjectId })._id.toString(),
      title: section.title,
      lessons: section.lessonIds
        .map((id) => byId.get(id.toString()))
        .filter((l): l is LessonDoc => Boolean(l))
        .map((l): StudioLessonOutline => ({
          id: l.id as string,
          title: l.title,
          type: l.type as LessonType,
          durationSec: l.durationSec,
          isPreview: l.isPreview,
          problem: lessonProblem(l, course.priceCents),
        })),
    })),
    checklist: buildChecklist(course, lessons),
  };
}

// ─── Courses ─────────────────────────────────────────────────────────────────

function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '') // remove accents: "café" → "cafe"
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'course'
  );
}

async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title);
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = attempt === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
    if (!(await Course.exists({ slug: candidate }))) return candidate;
  }
  throw new AppError(
    500,
    'SLUG_FAILED',
    'Could not create an address for this course. Try another title.',
  );
}

async function findCategory(slug: string) {
  const category = await Category.findOne({ slug });
  if (!category)
    throw new AppError(400, 'UNKNOWN_CATEGORY', 'Choose one of the listed categories.');
  return category;
}

export async function listMyCourses(user: UserDocument): Promise<StudioCourseSummary[]> {
  const courses = await Course.find({ instructorId: user._id }).sort({ updatedAt: -1 });
  return Promise.all(courses.map(toSummary));
}

export async function createCourse(
  user: UserDocument,
  input: CreateCourseInput,
): Promise<StudioCourse> {
  const category = await findCategory(input.categorySlug);
  const course = await Course.create({
    title: input.title,
    slug: await uniqueSlug(input.title),
    instructorId: user._id,
    categoryId: category._id,
    status: 'draft',
    priceCents: 0,
  });
  return getStudioCourse(user, course.id as string);
}

export async function updateCourse(
  user: UserDocument,
  courseId: string,
  input: UpdateCourseInput,
): Promise<StudioCourse> {
  const course = await loadOwnedCourse(user, courseId);
  const category = await findCategory(input.categorySlug);
  course.set({
    title: input.title,
    subtitle: input.subtitle,
    description: input.description,
    categoryId: category._id,
    level: input.level,
    priceCents: input.priceCents,
    currency: PLATFORM_CURRENCY,
    tags: input.tags,
    outcomes: input.outcomes,
    requirements: input.requirements,
    audience: input.audience,
  });
  await course.save();
  return getStudioCourse(user, courseId);
}

export async function setCover(
  user: UserDocument,
  courseId: string,
  image: Buffer,
): Promise<StudioCourse> {
  const course = await loadOwnedCourse(user, courseId);
  const webp = await processImage(image, { width: 1280, height: 720 }); // 16:9, like every cover
  const key = newKey(`covers/${course.id as string}`, 'webp');
  await saveBuffer('public', key, webp);
  await deleteFile('public', keyFromPublicUrl(course.coverImageUrl));
  course.coverImageUrl = publicUrl(key);
  await course.save();
  return getStudioCourse(user, courseId);
}

export async function removeCover(user: UserDocument, courseId: string): Promise<StudioCourse> {
  const course = await loadOwnedCourse(user, courseId);
  await deleteFile('public', keyFromPublicUrl(course.coverImageUrl));
  course.coverImageUrl = null;
  await course.save();
  return getStudioCourse(user, courseId);
}

async function deleteLessonFiles(lesson: LessonDoc) {
  await deleteFile('private', lesson.video?.fileKey);
  for (const caption of lesson.video?.captions ?? []) await deleteFile('private', caption.fileKey);
}

/** Only courses that were never published can be deleted (learners may depend on the others). */
export async function deleteCourse(user: UserDocument, courseId: string): Promise<void> {
  const course = await loadOwnedCourse(user, courseId);
  if (course.publishedAt || (course.stats?.enrollmentCount ?? 0) > 0) {
    throw new AppError(
      400,
      'COURSE_HAS_LEARNERS',
      'Published courses can’t be deleted, because learners may be taking them.',
    );
  }
  if (course.status === 'in_review') {
    throw new AppError(
      400,
      'COURSE_IN_REVIEW',
      'This course is being reviewed. Wait for the result before deleting it.',
    );
  }
  const lessons = await Lesson.find({ courseId: course._id });
  for (const lesson of lessons) await deleteLessonFiles(lesson);
  await Lesson.deleteMany({ courseId: course._id });
  await deleteFile('public', keyFromPublicUrl(course.coverImageUrl));
  await course.deleteOne();
}

export async function submitForReview(user: UserDocument, courseId: string): Promise<StudioCourse> {
  const course = await loadOwnedCourse(user, courseId);
  if (course.status !== 'draft' && course.status !== 'rejected') {
    throw new AppError(400, 'CANNOT_SUBMIT', 'Only draft courses can be submitted for review.');
  }
  const lessons = await Lesson.find({ courseId: course._id });
  const missing = buildChecklist(course, lessons).filter((item) => !item.ok);
  if (missing.length > 0) {
    throw new AppError(
      400,
      'NOT_READY',
      'Finish the checklist before submitting.',
      missing.map((m) => m.label),
    );
  }
  course.status = 'in_review';
  course.submittedAt = new Date();
  course.reviewNote = '';
  await course.save();
  return getStudioCourse(user, courseId);
}

// ─── Sections ────────────────────────────────────────────────────────────────

function findSection(course: CourseDocument, sectionId: string) {
  const section = course.sections.find(
    (s) => (s as unknown as { _id: Types.ObjectId })._id.toString() === sectionId,
  );
  if (!section) throw new AppError(404, 'SECTION_NOT_FOUND', 'This section doesn’t exist.');
  return section;
}

function swap<T>(list: T[], from: number, to: number) {
  const item = list[from]!;
  list[from] = list[to]!;
  list[to] = item;
}

export async function addSection(user: UserDocument, courseId: string, title: string) {
  const course = await loadOwnedCourse(user, courseId);
  if (course.sections.length >= 50)
    throw new AppError(400, 'TOO_MANY_SECTIONS', 'A course can have up to 50 sections.');
  course.sections.push({ title, lessonIds: [] });
  await course.save();
  return getStudioCourse(user, courseId);
}

export async function renameSection(
  user: UserDocument,
  courseId: string,
  sectionId: string,
  title: string,
) {
  const course = await loadOwnedCourse(user, courseId);
  findSection(course, sectionId).title = title;
  await course.save();
  return getStudioCourse(user, courseId);
}

export async function deleteSection(user: UserDocument, courseId: string, sectionId: string) {
  const course = await loadOwnedCourse(user, courseId);
  const section = findSection(course, sectionId);
  // trusted(): an operator written by us, not sent by a user (Phase 1 lesson §9).
  const inSection = { courseId: course._id, _id: trusted({ $in: section.lessonIds }) };
  const lessons = await Lesson.find(inSection);
  for (const lesson of lessons) await deleteLessonFiles(lesson);
  await Lesson.deleteMany(inSection);
  course.sections.pull({ _id: (section as unknown as { _id: Types.ObjectId })._id });
  await course.save();
  await recomputeCourseStats(course._id);
  return getStudioCourse(user, courseId);
}

export async function moveSection(
  user: UserDocument,
  courseId: string,
  sectionId: string,
  direction: MoveDirection,
) {
  const course = await loadOwnedCourse(user, courseId);
  const sections = [...course.sections];
  const index = sections.findIndex(
    (s) => (s as unknown as { _id: Types.ObjectId })._id.toString() === sectionId,
  );
  if (index === -1) throw new AppError(404, 'SECTION_NOT_FOUND', 'This section doesn’t exist.');
  const target = direction === 'up' ? index - 1 : index + 1;
  if (target >= 0 && target < sections.length) {
    swap(sections, index, target);
    course.set('sections', sections);
    await course.save();
  }
  return getStudioCourse(user, courseId);
}

// ─── Lessons ─────────────────────────────────────────────────────────────────

export async function addLesson(
  user: UserDocument,
  courseId: string,
  sectionId: string,
  title: string,
  type: LessonType,
) {
  const course = await loadOwnedCourse(user, courseId);
  const section = findSection(course, sectionId);
  if ((course.stats?.lessonCount ?? 0) >= 300)
    throw new AppError(400, 'TOO_MANY_LESSONS', 'A course can have up to 300 lessons.');
  const lesson = await Lesson.create({ courseId: course._id, title, type, durationSec: 0 });
  section.lessonIds.push(lesson._id);
  await course.save();
  await recomputeCourseStats(course._id);
  return { course: await getStudioCourse(user, courseId), lessonId: lesson.id as string };
}

function toStudioLesson(lesson: LessonDoc, sizeBytes: number | null): StudioLesson {
  return {
    id: lesson.id as string,
    courseId: lesson.courseId.toString(),
    title: lesson.title,
    type: lesson.type as LessonType,
    durationSec: lesson.durationSec,
    isPreview: lesson.isPreview,
    articleBody: lesson.article?.body ?? '',
    transcript: lesson.video?.transcript ?? '',
    video: {
      uploaded: Boolean(lesson.video?.fileKey),
      youtube: lesson.video?.youtube
        ? {
            videoId: lesson.video.youtube.videoId,
            title: lesson.video.youtube.title,
            channel: lesson.video.youtube.channel,
            channelUrl: lesson.video.youtube.channelUrl,
            license: lesson.video.youtube.license as YoutubeLicense,
          }
        : null,
      sizeBytes,
      captions: (lesson.video?.captions ?? []).map((c) => ({
        language: c.language ?? '',
        label: c.label ?? '',
      })),
    },
    quiz: {
      passPercent: lesson.quiz?.passPercent ?? 70,
      questions: (lesson.quiz?.questions ?? []).map((q) => ({
        prompt: q.prompt,
        kind: q.kind as 'single' | 'multiple',
        options: q.options.map((o) => o.text),
        correctOptionIndexes: q.options
          .map((o, i) => (q.correctOptionIds.some((id) => id.equals(o._id)) ? i : -1))
          .filter((i) => i >= 0),
        explanation: q.explanation,
      })),
    },
  };
}

export async function getStudioLesson(user: UserDocument, lessonId: string): Promise<StudioLesson> {
  const { lesson } = await loadOwnedLesson(user, lessonId);
  const size = lesson.video?.fileKey ? await fileSize('private', lesson.video.fileKey) : null;
  return toStudioLesson(lesson, size);
}

export async function updateLesson(
  user: UserDocument,
  lessonId: string,
  input: UpdateLessonInput,
): Promise<StudioLesson> {
  const { course, lesson } = await loadOwnedLesson(user, lessonId);
  if (input.title !== undefined) lesson.title = input.title;
  if (input.isPreview !== undefined) lesson.isPreview = input.isPreview;

  if (input.articleBody !== undefined) {
    if (lesson.type !== 'article')
      throw new AppError(400, 'WRONG_LESSON_TYPE', 'Only article lessons have text.');
    lesson.set('article.body', input.articleBody);
    lesson.durationSec = input.articleBody.trim() ? readingTimeSec(input.articleBody) : 0;
  }
  if (input.transcript !== undefined) {
    if (lesson.type !== 'video')
      throw new AppError(400, 'WRONG_LESSON_TYPE', 'Only video lessons have a transcript.');
    lesson.set('video.transcript', input.transcript);
  }
  if (input.quiz !== undefined) {
    if (lesson.type !== 'quiz')
      throw new AppError(400, 'WRONG_LESSON_TYPE', 'Only quiz lessons have questions.');
    // Options get fresh ids on every save; older attempts keep their scores (stored separately).
    const questions = input.quiz.questions.map((q) => {
      const options = q.options.map((text) => ({ _id: new Types.ObjectId(), text }));
      return {
        prompt: q.prompt,
        kind: q.kind,
        options,
        correctOptionIds: q.correctOptionIndexes.map((i) => options[i]!._id),
        explanation: q.explanation,
      };
    });
    lesson.set('quiz', { passPercent: input.quiz.passPercent, questions });
    lesson.durationSec = questions.length * SECONDS_PER_QUIZ_QUESTION;
  }
  await lesson.save();
  await recomputeCourseStats(course._id);
  return getStudioLesson(user, lessonId);
}

export async function deleteLesson(user: UserDocument, lessonId: string) {
  const { course, lesson } = await loadOwnedLesson(user, lessonId);
  for (const section of course.sections) {
    section.set(
      'lessonIds',
      section.lessonIds.filter((id) => !id.equals(lesson._id)),
    );
  }
  await course.save();
  await deleteLessonFiles(lesson);
  await lesson.deleteOne();
  await recomputeCourseStats(course._id);
  return getStudioCourse(user, course.id as string);
}

/** Moves a lesson one step; at the edge of a section it moves into the neighboring section. */
export async function moveLesson(user: UserDocument, lessonId: string, direction: MoveDirection) {
  const { course, lesson } = await loadOwnedLesson(user, lessonId);
  const sections = course.sections;
  const sIndex = sections.findIndex((s) => s.lessonIds.some((id) => id.equals(lesson._id)));
  if (sIndex === -1) throw lessonNotFound();
  const ids = [...sections[sIndex]!.lessonIds];
  const lIndex = ids.findIndex((id) => id.equals(lesson._id));
  const target = direction === 'up' ? lIndex - 1 : lIndex + 1;

  if (target >= 0 && target < ids.length) {
    swap(ids, lIndex, target);
    sections[sIndex]!.set('lessonIds', ids);
  } else {
    const neighbor = direction === 'up' ? sIndex - 1 : sIndex + 1;
    if (neighbor >= 0 && neighbor < sections.length) {
      ids.splice(lIndex, 1);
      sections[sIndex]!.set('lessonIds', ids);
      const other = [...sections[neighbor]!.lessonIds];
      if (direction === 'up') other.push(lesson._id);
      else other.unshift(lesson._id);
      sections[neighbor]!.set('lessonIds', other);
    }
  }
  await course.save();
  return getStudioCourse(user, course.id as string);
}

// ─── Video and captions ──────────────────────────────────────────────────────

export async function uploadVideo(
  user: UserDocument,
  lessonId: string,
  tempPath: string,
  durationSec: number,
) {
  try {
    const { course, lesson } = await loadOwnedLesson(user, lessonId);
    if (lesson.type !== 'video')
      throw new AppError(400, 'WRONG_LESSON_TYPE', 'Only video lessons take a video.');
    if (!Number.isFinite(durationSec) || durationSec < 1 || durationSec > 10 * 3600) {
      throw new AppError(
        400,
        'INVALID_DURATION',
        'The video length could not be read. Try another file.',
      );
    }
    const extension = await assertVideoFile(tempPath);
    const key = newKey(`videos/${lesson.id as string}`, extension);
    await moveIntoStorage('private', key, tempPath);
    await deleteFile('private', lesson.video?.fileKey);
    lesson.set('video.fileKey', key);
    lesson.set('video.youtube', null); // an uploaded file replaces a YouTube video
    lesson.durationSec = Math.round(durationSec);
    await lesson.save();
    await recomputeCourseStats(course._id);
    return getStudioLesson(user, lessonId);
  } finally {
    // If anything failed, don't leave the temporary file behind. (After a successful move it
    // no longer exists, and `force` makes this a no-op.)
    const { rm } = await import('node:fs/promises');
    await rm(tempPath, { force: true });
  }
}

export async function removeVideo(user: UserDocument, lessonId: string) {
  const { course, lesson } = await loadOwnedLesson(user, lessonId);
  await deleteFile('private', lesson.video?.fileKey);
  lesson.set('video.fileKey', null);
  lesson.durationSec = 0;
  await lesson.save();
  await recomputeCourseStats(course._id);
  return getStudioLesson(user, lessonId);
}

/**
 * Makes a video lesson play a YouTube video. The server checks with YouTube that the video
 * exists and may be embedded, and (with a YouTube key) that a Creative Commons claim is true.
 */
export async function setYouTubeVideo(user: UserDocument, lessonId: string, input: YoutubeInput) {
  const { course, lesson } = await loadOwnedLesson(user, lessonId);
  if (lesson.type !== 'video')
    throw new AppError(400, 'WRONG_LESSON_TYPE', 'Only video lessons take a video.');
  const videoId = parseYouTubeId(input.url)!; // the input schema already checked the link
  const facts = await lookUpYouTubeVideo(videoId);

  if (input.license === 'cc-by' && facts.licenseOnYouTube === 'youtube') {
    throw new AppError(
      400,
      'NOT_CREATIVE_COMMONS',
      'YouTube lists this video under the standard licence, not Creative Commons. Choose “Someone else’s video” (free courses only) or another video.',
    );
  }
  const durationSec = facts.durationSec ?? input.durationSec;
  if (!durationSec) {
    throw new AppError(400, 'DURATION_REQUIRED', 'Enter the video’s length.', [
      { path: 'durationSec', message: 'Enter the video’s length in minutes.' },
    ]);
  }

  // A YouTube video replaces an uploaded file and its captions (YouTube has its own).
  await deleteFile('private', lesson.video?.fileKey);
  for (const caption of lesson.video?.captions ?? []) await deleteFile('private', caption.fileKey);
  lesson.set('video.fileKey', null);
  lesson.set('video.captions', []);
  lesson.set('video.youtube', {
    videoId,
    title: facts.title,
    channel: facts.channel,
    channelUrl: facts.channelUrl,
    license: input.license,
  });
  lesson.durationSec = Math.round(durationSec);
  await lesson.save();
  await recomputeCourseStats(course._id);
  return getStudioLesson(user, lessonId);
}

export async function removeYouTubeVideo(user: UserDocument, lessonId: string) {
  const { course, lesson } = await loadOwnedLesson(user, lessonId);
  lesson.set('video.youtube', null);
  lesson.durationSec = 0;
  await lesson.save();
  await recomputeCourseStats(course._id);
  return getStudioLesson(user, lessonId);
}

export async function addCaption(
  user: UserDocument,
  lessonId: string,
  data: Buffer,
  language: string,
  label: string,
) {
  const { lesson } = await loadOwnedLesson(user, lessonId);
  if (lesson.type !== 'video')
    throw new AppError(400, 'WRONG_LESSON_TYPE', 'Only video lessons take captions.');
  if ((lesson.video?.captions?.length ?? 0) >= MAX_CAPTIONS) {
    throw new AppError(
      400,
      'TOO_MANY_CAPTIONS',
      `A video can have up to ${MAX_CAPTIONS} caption files.`,
    );
  }
  assertCaptionFile(data);
  const key = newKey(`captions/${lesson.id as string}`, 'vtt');
  await saveBuffer('private', key, data);
  lesson.video!.captions.push({ language, label, fileKey: key });
  await lesson.save();
  return getStudioLesson(user, lessonId);
}

export async function removeCaption(user: UserDocument, lessonId: string, index: number) {
  const { lesson } = await loadOwnedLesson(user, lessonId);
  const caption = lesson.video?.captions?.[index];
  if (!caption) throw new AppError(404, 'CAPTION_NOT_FOUND', 'This caption file doesn’t exist.');
  await deleteFile('private', caption.fileKey);
  lesson.video!.captions.splice(index, 1);
  await lesson.save();
  return getStudioLesson(user, lessonId);
}
