import type { CourseLevel } from '@meridian/shared';

/** The shape of starter content, written by hand in the files next to this one. */
export interface SeedQuestion {
  prompt: string;
  kind?: 'single' | 'multiple';
  options: string[];
  /** Positions (0-based) of the correct options. */
  correct: number[];
  explanation: string;
}

export interface SeedLesson {
  title: string;
  type: 'article' | 'quiz';
  isPreview?: boolean;
  body?: string; // Markdown, for articles
  quiz?: { passPercent?: number; questions: SeedQuestion[] };
}

export interface SeedCourse {
  slug: string;
  title: string;
  subtitle: string;
  description: string; // Markdown
  category: string; // category slug
  level: CourseLevel;
  tags: string[];
  outcomes: string[];
  requirements: string[];
  audience: string[];
  sections: { title: string; lessons: SeedLesson[] }[];
}
