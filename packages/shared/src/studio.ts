import type { YoutubeVideo } from './youtube.js';
import { z } from 'zod';
import {
  COURSE_LEVELS,
  LESSON_TYPES,
  type CategoryColor,
  type CourseLevel,
  type LessonType,
} from './catalog.js';
import { priceCentsSchema } from './payments.js';

/**
 * Instructor Studio and admin review: the rules for building a course.
 * The same schemas check the forms in the browser and the requests on the server.
 */

export const COURSE_STATUSES = ['draft', 'in_review', 'published', 'rejected', 'archived'] as const;
export type CourseStatus = (typeof COURSE_STATUSES)[number];

const line = (max: number, label = 'This') =>
  z
    .string()
    .trim()
    .min(1, { error: `${label} can’t be empty.` })
    .max(max, { error: `Use at most ${max} characters.` });

export const courseTitleSchema = z
  .string()
  .trim()
  .min(5, { error: 'Use at least 5 characters for the title.' })
  .max(120, { error: 'Use at most 120 characters.' });

export const createCourseSchema = z.object({
  title: courseTitleSchema,
  categorySlug: z.string().trim().min(1, { error: 'Choose a category.' }),
});
export type CreateCourseInput = z.infer<typeof createCourseSchema>;

export const updateCourseSchema = z.object({
  title: courseTitleSchema,
  subtitle: z.string().trim().max(200, { error: 'Use at most 200 characters.' }),
  description: z.string().trim().max(20_000, { error: 'The description is too long.' }),
  categorySlug: z.string().trim().min(1, { error: 'Choose a category.' }),
  level: z.enum(COURSE_LEVELS),
  priceCents: priceCentsSchema,
  tags: z.array(line(30, 'A tag')).max(10, { error: 'Use at most 10 tags.' }),
  outcomes: z.array(line(160, 'An outcome')).max(12, { error: 'Use at most 12 outcomes.' }),
  requirements: z
    .array(line(160, 'A requirement'))
    .max(10, { error: 'Use at most 10 requirements.' }),
  audience: z.array(line(160, 'An entry')).max(10, { error: 'Use at most 10 entries.' }),
});
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;

export const sectionTitleSchema = z.object({ title: line(120, 'The section title') });
export const moveSchema = z.object({ direction: z.enum(['up', 'down']) });
export type MoveDirection = z.infer<typeof moveSchema>['direction'];

export const createLessonSchema = z.object({
  title: line(120, 'The lesson title'),
  type: z.enum(LESSON_TYPES),
});
export type CreateLessonInput = z.infer<typeof createLessonSchema>;

export const quizQuestionInputSchema = z
  .object({
    prompt: line(500, 'The question'),
    kind: z.enum(['single', 'multiple']),
    options: z
      .array(line(300, 'An answer option'))
      .min(2, { error: 'Give at least 2 answer options.' })
      .max(8, { error: 'Use at most 8 answer options.' }),
    correctOptionIndexes: z
      .array(z.number().int().min(0))
      .min(1, { error: 'Mark the correct answer.' }),
    explanation: z.string().trim().max(1000, { error: 'Use at most 1,000 characters.' }),
  })
  .superRefine((q, ctx) => {
    if (q.correctOptionIndexes.some((i) => i >= q.options.length)) {
      ctx.addIssue({
        code: 'custom',
        path: ['correctOptionIndexes'],
        message: 'A correct answer points to a missing option.',
      });
    }
    if (q.kind === 'single' && q.correctOptionIndexes.length !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['correctOptionIndexes'],
        message: 'A single-answer question needs exactly one correct answer.',
      });
    }
  });
export type QuizQuestionInput = z.infer<typeof quizQuestionInputSchema>;

export const updateLessonSchema = z.object({
  title: line(120, 'The lesson title').optional(),
  isPreview: z.boolean().optional(),
  articleBody: z.string().max(50_000, { error: 'This article is too long.' }).optional(),
  transcript: z.string().max(100_000, { error: 'This transcript is too long.' }).optional(),
  quiz: z
    .object({
      passPercent: z.number().int().min(0).max(100),
      questions: z.array(quizQuestionInputSchema).max(50, { error: 'Use at most 50 questions.' }),
    })
    .optional(),
});
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;

export const rejectCourseSchema = z.object({
  note: z
    .string()
    .trim()
    .min(10, { error: 'Explain what needs to change (at least 10 characters).' })
    .max(2000, { error: 'Use at most 2,000 characters.' }),
});

export const captionUploadSchema = z.object({
  language: z
    .string()
    .trim()
    .regex(/^[a-z]{2,3}(-[A-Z]{2})?$/, { error: 'Use a language code such as "en" or "pt-BR".' }),
  label: line(40, 'The label'),
});

export const VIDEO_MAX_BYTES = 1024 * 1024 * 1024; // 1 GB
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const CAPTION_MAX_BYTES = 512 * 1024; // 512 KB

/** One item of the "ready to submit?" checklist. */
export interface ChecklistItem {
  id: string;
  label: string;
  ok: boolean;
}

export interface StudioCourseSummary {
  id: string;
  slug: string;
  title: string;
  status: CourseStatus;
  reviewNote: string;
  category: { slug: string; name: string; color: CategoryColor };
  lessonCount: number;
  totalDurationSec: number;
  enrollmentCount: number;
  coverImageUrl: string | null;
  updatedAt: string;
  publishedAt: string | null;
}

export interface StudioLessonOutline {
  id: string;
  title: string;
  type: LessonType;
  durationSec: number;
  isPreview: boolean;
  /** Why this lesson isn't ready yet (e.g. "No video uploaded"), or null when it is. */
  problem: string | null;
}

export interface StudioCourse extends StudioCourseSummary {
  subtitle: string;
  priceCents: number;
  currency: string;
  description: string;
  level: CourseLevel;
  tags: string[];
  outcomes: string[];
  requirements: string[];
  audience: string[];
  instructor: { id: string; name: string };
  sections: { id: string; title: string; lessons: StudioLessonOutline[] }[];
  checklist: ChecklistItem[];
}

export interface StudioLesson {
  id: string;
  courseId: string;
  title: string;
  type: LessonType;
  durationSec: number;
  isPreview: boolean;
  articleBody: string;
  transcript: string;
  video: {
    uploaded: boolean;
    youtube: YoutubeVideo | null;
    sizeBytes: number | null;
    captions: { language: string; label: string }[];
  };
  quiz: { passPercent: number; questions: QuizQuestionInput[] };
}

export interface ReviewQueueItem extends StudioCourseSummary {
  instructor: { id: string; name: string };
  submittedAt: string;
}
