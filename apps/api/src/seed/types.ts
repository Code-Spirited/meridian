import type { CourseLevel, YoutubeVideo } from '@meridian/shared';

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
  type: 'article' | 'quiz' | 'video';
  isPreview?: boolean;
  /** For video lessons: a checked YouTube video (public, embeddable, licence confirmed). */
  youtube?: YoutubeVideo & { durationSec: number };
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
  /** A cover picture served by the website, e.g. '/visuals/covers/<slug>.webp'. */
  coverImage?: string;
  /** In paise (₹1 = 100). Leave out for a free course. */
  priceCents?: number;
  tags: string[];
  outcomes: string[];
  requirements: string[];
  audience: string[];
  sections: { title: string; lessons: SeedLesson[] }[];
}
