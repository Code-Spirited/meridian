import { z } from 'zod';
import type { CategoryColor, CourseSummary, LessonType, SectionOutline } from './catalog.js';
import type { YoutubeVideo } from './youtube.js';

/** Shapes for learning: enrollment, the lesson player, quizzes, notes and progress. */

export interface EnrollmentInfo {
  enrolledAt: string;
  completedLessonIds: string[];
  percent: number;
  lastLessonId: string | null;
  completedAt: string | null;
}

/** What the player needs about the course: the outline plus the learner's progress. */
export interface PlayerCourse {
  id: string;
  slug: string;
  title: string;
  category: { slug: string; name: string; color: CategoryColor };
  instructorName: string;
  lessonCount: number;
  sections: SectionOutline[];
}

export interface PlayerOutlineResponse {
  course: PlayerCourse;
  enrollment: EnrollmentInfo | null;
  /** True when the viewer is the instructor or an admin (they can open every lesson). */
  isStaff: boolean;
  status: 'draft' | 'in_review' | 'published' | 'rejected' | 'archived';
}

export interface QuizQuestionView {
  id: string;
  prompt: string;
  kind: 'single' | 'multiple';
  options: { id: string; text: string }[];
}

/** One lesson's content. Quiz answers are never included. */
export interface PlayerLesson {
  id: string;
  title: string;
  type: LessonType;
  durationSec: number;
  isPreview: boolean;
  article: { body: string } | null;
  quiz: { passPercent: number; questions: QuizQuestionView[] } | null;
  /** Video lessons: the stream and caption addresses are built from the lesson id. */
  video: {
    available: boolean;
    /** Set when the video plays from YouTube instead of an uploaded file. */
    youtube: YoutubeVideo | null;
    captions: { index: number; language: string; label: string }[];
    transcript: string;
  } | null;
}

export interface PlayerLessonResponse {
  lesson: PlayerLesson;
  /**
   * "enrolled": full access, progress is saved. "preview": a free preview, nothing is saved.
   * "staff": the course's instructor or an admin checking it (even before it's published).
   */
  access: 'enrolled' | 'preview' | 'staff';
  completed: boolean;
  bestScore: number | null;
  /** Where to resume a video, in seconds. */
  positionSec: number | null;
}

export const videoPositionSchema = z.object({ positionSec: z.number().min(0).max(36_000) });

export const quizSubmissionSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().regex(/^[a-f0-9]{24}$/),
        optionIds: z.array(z.string().regex(/^[a-f0-9]{24}$/)).max(20),
      }),
    )
    .max(100),
});
export type QuizSubmission = z.infer<typeof quizSubmissionSchema>;

export interface QuizQuestionResult {
  questionId: string;
  correct: boolean;
  correctOptionIds: string[];
  explanation: string;
}

export interface QuizResult {
  scorePercent: number;
  correctCount: number;
  total: number;
  passed: boolean;
  passPercent: number;
  results: QuizQuestionResult[];
  /** null when nothing was saved (preview). */
  progress: EnrollmentInfo | null;
  courseJustCompleted: boolean;
  certificateCode: string | null;
}

export interface CompleteLessonResponse {
  progress: EnrollmentInfo;
  courseJustCompleted: boolean;
  /** Set when the course is complete: the code of the learner's certificate. */
  certificateCode: string | null;
}

export const NOTE_MAX = 2000;
export const noteSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, { error: 'Write something first.' })
    .max(NOTE_MAX, { error: `Notes can be up to ${NOTE_MAX.toLocaleString('en')} characters.` }),
});
export type NoteInput = z.infer<typeof noteSchema>;

export interface NoteInfo {
  id: string;
  lessonId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

/** A course in "My Learning". */
export interface MyCourse {
  course: CourseSummary;
  enrollment: EnrollmentInfo;
  completedLessonCount: number;
  /** Where "Continue" should take the learner; null when everything is done. */
  nextLesson: { id: string; title: string; type: LessonType } | null;
  lastAccessedAt: string;
}

export interface LearningStats {
  /** Days in a row with learning activity, ending today or yesterday (in the learner's time zone). */
  streakDays: number;
  longestStreak: number;
  activeToday: boolean;
  /** Estimated from the length of completed lessons. */
  minutesLearned: number;
  lessonsCompleted: number;
  coursesCompleted: number;
  coursesInProgress: number;
}
