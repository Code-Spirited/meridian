import { z } from 'zod';

/**
 * Catalog shapes and search rules shared by the website and the API.
 * The same `catalogQuerySchema` reads the Explore page's address (?level=beginner&sort=newest)
 * in the browser and validates the very same parameters on the server.
 */

export const COURSE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type CourseLevel = (typeof COURSE_LEVELS)[number];

export const LESSON_TYPES = ['video', 'article', 'quiz'] as const;
export type LessonType = (typeof LESSON_TYPES)[number];

/** Each category has a quiet color, used for its title bar, icon and generated cover art. */
export const CATEGORY_COLORS = [
  'sage',
  'sky',
  'lavender',
  'rose',
  'amber',
  'teal',
  'clay',
  'slate',
  'plum',
] as const;
export type CategoryColor = (typeof CATEGORY_COLORS)[number];

export const DURATION_BANDS = {
  short: { label: 'Under 1 hour', minSec: 0, maxSec: 3600 },
  medium: { label: '1–3 hours', minSec: 3600, maxSec: 3 * 3600 },
  long: { label: 'Over 3 hours', minSec: 3 * 3600, maxSec: Number.POSITIVE_INFINITY },
} as const;
export type DurationBand = keyof typeof DURATION_BANDS;

export const SORT_OPTIONS = {
  relevance: 'Best match',
  newest: 'Newest',
  popular: 'Most popular',
  rating: 'Highest rated',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
} as const;
export type SortOption = keyof typeof SORT_OPTIONS;

export const CATALOG_PAGE_SIZE = 12;

/** Turns "" into undefined, so empty URL parameters count as "not set". */
const optionalParam = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' || value === null ? undefined : value), schema.optional());

export const catalogQuerySchema = z.object({
  q: optionalParam(z.string().trim().max(100)),
  category: optionalParam(
    z
      .string()
      .trim()
      .max(60)
      .regex(/^[a-z0-9-]+$/),
  ),
  level: optionalParam(z.enum(COURSE_LEVELS)),
  price: optionalParam(z.enum(['free', 'paid'])),
  duration: optionalParam(z.enum(['short', 'medium', 'long'])),
  sort: optionalParam(z.enum(Object.keys(SORT_OPTIONS) as [SortOption, ...SortOption[]])),
  page: optionalParam(z.coerce.number().int().min(1).max(1000)),
});
export type CatalogQuery = z.infer<typeof catalogQuerySchema>;

export interface CategoryInfo {
  id: string;
  slug: string;
  name: string;
  description: string;
  color: CategoryColor;
  icon: string;
  courseCount: number;
}

export interface InstructorSummary {
  id: string;
  name: string;
  headline: string;
}

/** What a course card needs. */
export interface CourseSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  level: CourseLevel;
  priceCents: number;
  currency: string;
  coverImageUrl: string | null;
  category: Pick<CategoryInfo, 'slug' | 'name' | 'color'>;
  instructor: InstructorSummary;
  lessonCount: number;
  totalDurationSec: number;
  enrollmentCount: number;
  ratingAvg: number | null;
  ratingCount: number;
  publishedAt: string;
}

export interface LessonOutline {
  id: string;
  title: string;
  type: LessonType;
  durationSec: number;
  isPreview: boolean;
}

export interface SectionOutline {
  id: string;
  title: string;
  durationSec: number;
  lessons: LessonOutline[];
}

/** Everything the course page shows. Never includes lesson content or quiz answers. */
export interface CourseDetail extends CourseSummary {
  description: string; // Markdown
  outcomes: string[];
  requirements: string[];
  audience: string[];
  tags: string[];
  language: string;
  updatedAt: string;
  instructor: InstructorSummary & { bio: string; avatarUrl: string | null };
  sections: SectionOutline[];
}

export interface CourseListResponse {
  items: CourseSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface InstructorProfile {
  id: string;
  name: string;
  headline: string;
  bio: string;
  avatarUrl: string | null;
  courseCount: number;
  courses: CourseSummary[];
}

/** "1h 25m", "45 min", "3 min", "40 sec" */
export function formatDuration(totalSec: number): string {
  if (totalSec > 0 && totalSec < 60) return `${Math.round(totalSec)} sec`;
  const minutes = Math.max(1, Math.round(totalSec / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

/** "Free" or "$29" / "$29.50", in the visitor's number style. */
export function formatPrice(priceCents: number, currency = 'USD', locale?: string): string {
  if (priceCents === 0) return 'Free';
  return formatMoney(priceCents, currency, locale);
}

/** An amount of money, always with its currency ("₹0", not "Free"): for revenue and totals. */
export function formatMoney(amountCents: number, currency = 'USD', locale?: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: amountCents % 100 === 0 ? 0 : 2,
  }).format(amountCents / 100);
}

/** Reading time for article lessons: about 200 words per minute, at least one minute. */
export function readingTimeSec(markdown: string): number {
  const words = markdown
    .replace(/[#>*_`\-[\]()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(60, Math.round((words / 200) * 60));
}
