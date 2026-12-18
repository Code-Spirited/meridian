import { randomBytes } from 'node:crypto';
import { trusted, Types } from 'mongoose';
import { PLATFORM_CURRENCY, readingTimeSec } from '@meridian/shared';
import { hashPassword } from '../lib/password.js';
import { Category } from '../models/category.model.js';
import { Course } from '../models/course.model.js';
import { Lesson } from '../models/lesson.model.js';
import { User } from '../models/user.model.js';
import { recomputeCourseStats } from '../modules/catalog/course-stats.js';
import { seedCategories } from './categories.js';
import { gitAndGithubEssentials } from './courses/git-and-github-essentials.js';
import { theArtOfCloseReading } from './courses/the-art-of-close-reading.js';
import { thinkingLikeAScientist } from './courses/thinking-like-a-scientist.js';
import { howTheWebWorks } from './courses/how-the-web-works.js';
import { studySmarter } from './courses/study-smarter.js';
import { visualDesignFundamentals } from './courses/visual-design-fundamentals.js';
import type { SeedCourse, SeedLesson } from './types.js';

/**
 * Loads Meridian's starter content: categories, the "Meridian Team" instructor and the
 * starter courses. Safe to run again: it updates what exists instead of duplicating it
 * ("idempotent"). It never invents reviews, ratings or learner counts.
 */
export const starterCourses: SeedCourse[] = [
  howTheWebWorks,
  studySmarter,
  visualDesignFundamentals,
  gitAndGithubEssentials,
  thinkingLikeAScientist,
  theArtOfCloseReading,
];
export const TEAM_EMAIL = 'team@meridian.local';
const SECONDS_PER_QUIZ_QUESTION = 45;

async function upsertTeamInstructor() {
  const existing = await User.findOne({ email: TEAM_EMAIL });
  if (existing) return existing;
  // A system account: its password is random and never shown, so nobody can sign in as it.
  return User.create({
    name: 'Meridian Team',
    email: TEAM_EMAIL,
    passwordHash: await hashPassword(randomBytes(32).toString('base64url')),
    roles: ['learner', 'instructor'],
    headline: 'The people behind Meridian',
    bio: 'We write Meridian’s starter courses: short, practical introductions, checked for accuracy and written in plain language.',
    emailVerifiedAt: new Date(),
  });
}

async function upsertCategories() {
  for (const [order, category] of seedCategories.entries()) {
    await Category.findOneAndUpdate(
      { slug: category.slug },
      { ...category, order },
      { upsert: true },
    );
  }
}

/** The ids an existing quiz already uses, so reloading keeps questions and answers stable. */
type PreviousQuiz = {
  prompt: string;
  _id: Types.ObjectId;
  options: { _id: Types.ObjectId; text: string }[];
}[];

function lessonDocument(
  courseId: Types.ObjectId,
  lesson: SeedLesson,
  previousQuiz: PreviousQuiz = [],
) {
  if (lesson.type === 'video') {
    const { durationSec, ...youtube } = lesson.youtube!;
    return {
      courseId,
      title: lesson.title,
      type: 'video',
      isPreview: lesson.isPreview ?? false,
      durationSec,
      video: { fileKey: null, captions: [], transcript: '', youtube },
    };
  }
  if (lesson.type === 'article') {
    return {
      courseId,
      title: lesson.title,
      type: 'article',
      isPreview: lesson.isPreview ?? false,
      durationSec: readingTimeSec(lesson.body ?? ''),
      article: { body: lesson.body ?? '' },
    };
  }
  const questions = (lesson.quiz?.questions ?? []).map((q) => {
    const before = previousQuiz.find((p) => p.prompt === q.prompt);
    const options = q.options.map((text) => ({
      _id: before?.options.find((o) => o.text === text)?._id ?? new Types.ObjectId(),
      text,
    }));
    return {
      _id: before?._id ?? new Types.ObjectId(),
      prompt: q.prompt,
      kind: q.kind ?? 'single',
      options,
      correctOptionIds: q.correct.map((index) => options[index]!._id),
      explanation: q.explanation,
    };
  });
  return {
    courseId,
    title: lesson.title,
    type: 'quiz',
    isPreview: lesson.isPreview ?? false,
    durationSec: questions.length * SECONDS_PER_QUIZ_QUESTION,
    quiz: { passPercent: lesson.quiz?.passPercent ?? 70, questions },
  };
}

async function upsertCourse(seed: SeedCourse, instructorId: Types.ObjectId, publishedAt: Date) {
  const category = await Category.findOne({ slug: seed.category });
  if (!category) throw new Error(`Unknown category "${seed.category}" in course "${seed.slug}"`);

  let course = await Course.findOne({ slug: seed.slug });
  if (!course) {
    course = new Course({
      slug: seed.slug,
      instructorId,
      categoryId: category._id,
      title: seed.title,
    });
  }
  // Existing lessons are UPDATED in place (matched by title), never deleted and recreated:
  // learners' progress, notes, questions and "resume" links point at lesson ids, and new
  // ids would silently orphan all of them.
  const existing = await Lesson.find({ courseId: course._id }).select(
    '+quiz.questions.correctOptionIds',
  );
  const byTitle = new Map(existing.map((l) => [l.title, l]));

  course.set({
    title: seed.title,
    subtitle: seed.subtitle,
    description: seed.description,
    instructorId,
    categoryId: category._id,
    tags: seed.tags,
    level: seed.level,
    priceCents: seed.priceCents ?? 0,
    coverImageUrl: seed.coverImage ?? null,
    currency: PLATFORM_CURRENCY,
    outcomes: seed.outcomes,
    requirements: seed.requirements,
    audience: seed.audience,
    status: 'published',
    publishedAt: course.publishedAt ?? publishedAt,
    sections: [],
  });
  await course.save();

  const sections = [];
  for (const section of seed.sections) {
    const lessonIds = [];
    for (const lesson of section.lessons) {
      const previous = byTitle.get(lesson.title);
      const doc = lessonDocument(
        course._id,
        lesson,
        (previous?.quiz?.questions ?? []) as unknown as PreviousQuiz,
      );
      if (previous && previous.type === lesson.type) {
        previous.set(doc);
        await previous.save();
        lessonIds.push(previous._id);
      } else {
        const created = new Lesson(doc);
        await created.save();
        lessonIds.push(created._id);
      }
    }
    sections.push({ title: section.title, lessonIds });
  }
  // Lessons that are no longer part of the course are removed.
  await Lesson.deleteMany({
    courseId: course._id,
    _id: trusted({ $nin: sections.flatMap((s) => s.lessonIds) }),
  });
  course.set('sections', sections);
  await course.save();
  await recomputeCourseStats(course._id);
  return sections.reduce((n, s) => n + s.lessonIds.length, 0);
}

export async function seedStarterContent(): Promise<{ courses: number; lessons: number }> {
  await upsertCategories();
  const team = await upsertTeamInstructor();
  let lessons = 0;
  for (const [index, seed] of starterCourses.entries()) {
    // Spread publication times a minute apart so "Newest" has a stable order.
    const publishedAt = new Date(Date.now() - index * 60_000);
    lessons += await upsertCourse(seed, team._id, publishedAt);
  }
  return { courses: starterCourses.length, lessons };
}
