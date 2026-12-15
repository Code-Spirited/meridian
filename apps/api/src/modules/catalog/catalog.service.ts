import { isValidObjectId, trusted, type SortOrder, type Types } from 'mongoose';
import {
  CATALOG_PAGE_SIZE,
  DURATION_BANDS,
  type CatalogQuery,
  type CategoryColor,
  type CategoryInfo,
  type CourseDetail,
  type CourseLevel,
  type CourseListResponse,
  type CourseSummary,
  type InstructorProfile,
  type LessonType,
} from '@meridian/shared';
import { AppError } from '../../middleware/errors.js';
import { Category } from '../../models/category.model.js';
import { Course, type CourseFields } from '../../models/course.model.js';
import { Lesson } from '../../models/lesson.model.js';
import { User } from '../../models/user.model.js';

/**
 * Read-only catalog: what visitors can browse. Only PUBLISHED courses are ever returned.
 *
 * Note on `trusted()`: the database connection blocks query operators such as `$gte` by
 * default, because they could come from an attacker. The operators below are written by us
 * from values that were already validated, so we mark them as trusted.
 */

const PUBLISHED = 'published';

export interface PopulatedCourse extends Omit<CourseFields, 'instructorId' | 'categoryId'> {
  _id: Types.ObjectId;
  instructorId: {
    _id: Types.ObjectId;
    name: string;
    headline: string;
    bio: string;
    avatarUrl: string | null;
  };
  categoryId: { slug: string; name: string; color: CategoryColor };
  updatedAt: Date;
}

export const populate = [
  { path: 'instructorId', select: 'name headline bio avatarUrl' },
  { path: 'categoryId', select: 'slug name color' },
];

export function toSummary(course: PopulatedCourse): CourseSummary {
  const stats = course.stats;
  return {
    id: course._id.toString(),
    slug: course.slug,
    title: course.title,
    subtitle: course.subtitle,
    level: course.level as CourseLevel,
    priceCents: course.priceCents,
    currency: course.currency,
    coverImageUrl: course.coverImageUrl ?? null,
    category: {
      slug: course.categoryId.slug,
      name: course.categoryId.name,
      color: course.categoryId.color,
    },
    instructor: {
      id: course.instructorId._id.toString(),
      name: course.instructorId.name,
      headline: course.instructorId.headline,
    },
    lessonCount: stats?.lessonCount ?? 0,
    totalDurationSec: stats?.totalDurationSec ?? 0,
    enrollmentCount: stats?.enrollmentCount ?? 0,
    ratingAvg: stats?.ratingAvg ?? null,
    ratingCount: stats?.ratingCount ?? 0,
    publishedAt: (course.publishedAt ?? new Date(0)).toISOString(),
  };
}

// ─── Categories ──────────────────────────────────────────────────────────────

export async function listCategories(): Promise<CategoryInfo[]> {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ order: 1, name: 1 }).lean(),
    Course.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { status: PUBLISHED } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]),
  ]);
  const countById = new Map(counts.map((c) => [c._id.toString(), c.count]));
  return categories.map((c) => ({
    id: c._id.toString(),
    slug: c.slug,
    name: c.name,
    description: c.description,
    color: c.color as CategoryColor,
    icon: c.icon,
    courseCount: countById.get(c._id.toString()) ?? 0,
  }));
}

// ─── Course list (Explore) ───────────────────────────────────────────────────

export async function listCourses(query: CatalogQuery): Promise<CourseListResponse> {
  const page = query.page ?? 1;
  const pageSize = CATALOG_PAGE_SIZE;
  const filter: Record<string, unknown> = { status: PUBLISHED };

  if (query.category) {
    const category = await Category.findOne({ slug: query.category }, { _id: 1 }).lean();
    if (!category) return { items: [], total: 0, page, pageSize };
    filter.categoryId = category._id;
  }
  if (query.level) filter.level = query.level;
  if (query.price === 'free') filter.priceCents = 0;
  if (query.price === 'paid') filter.priceCents = trusted({ $gt: 0 });
  if (query.duration) {
    const band = DURATION_BANDS[query.duration];
    filter['stats.totalDurationSec'] = trusted(
      Number.isFinite(band.maxSec)
        ? { $gte: band.minSec, $lt: band.maxSec }
        : { $gte: band.minSec },
    );
  }
  if (query.q) filter.$text = trusted({ $search: query.q });

  const sortKey = query.sort ?? (query.q ? 'relevance' : 'newest');
  const sorts: Record<string, Record<string, SortOrder | { $meta: 'textScore' }>> = {
    relevance: query.q ? { score: { $meta: 'textScore' }, publishedAt: -1 } : { publishedAt: -1 },
    newest: { publishedAt: -1 },
    popular: { 'stats.enrollmentCount': -1, publishedAt: -1 },
    rating: { 'stats.ratingAvg': -1, 'stats.ratingCount': -1, publishedAt: -1 },
    'price-asc': { priceCents: 1, publishedAt: -1 },
    'price-desc': { priceCents: -1, publishedAt: -1 },
  };
  const sort = { ...sorts[sortKey], _id: -1 as const };
  const projection = query.q ? { score: { $meta: 'textScore' } } : {};

  const [items, total] = await Promise.all([
    Course.find(filter, projection)
      .sort(sort)
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate(populate)
      .lean<PopulatedCourse[]>(),
    Course.countDocuments(filter),
  ]);

  return { items: items.map(toSummary), total, page, pageSize };
}

// ─── One course (course page) ────────────────────────────────────────────────

export async function getCourseBySlug(slug: string): Promise<CourseDetail> {
  const course = await Course.findOne({ slug, status: PUBLISHED })
    .populate(populate)
    .lean<PopulatedCourse>();
  if (!course)
    throw new AppError(404, 'COURSE_NOT_FOUND', 'This course doesn’t exist or isn’t available.');

  // Only the outline of each lesson: never content, and never quiz answers.
  const lessons = await Lesson.find(
    { courseId: course._id },
    { title: 1, type: 1, durationSec: 1, isPreview: 1 },
  ).lean();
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
    ...toSummary(course),
    description: course.description,
    outcomes: course.outcomes,
    requirements: course.requirements,
    audience: course.audience,
    tags: course.tags,
    language: course.language,
    updatedAt: course.updatedAt.toISOString(),
    instructor: {
      id: course.instructorId._id.toString(),
      name: course.instructorId.name,
      headline: course.instructorId.headline,
      bio: course.instructorId.bio,
      avatarUrl: course.instructorId.avatarUrl ?? null,
    },
    sections,
  };
}

// ─── Instructor page ─────────────────────────────────────────────────────────

export async function getInstructorProfile(id: string): Promise<InstructorProfile> {
  const notFound = new AppError(404, 'INSTRUCTOR_NOT_FOUND', 'This instructor doesn’t exist.');
  if (!isValidObjectId(id)) throw notFound;

  const user = await User.findOne({ _id: id, status: 'active' }).lean();
  if (!user) throw notFound;

  const courses = await Course.find({ instructorId: user._id, status: PUBLISHED })
    .sort({ publishedAt: -1 })
    .populate(populate)
    .lean<PopulatedCourse[]>();
  // Only people who teach (or have published courses) have a public page.
  if (courses.length === 0 && !user.roles.includes('instructor')) throw notFound;

  return {
    id: user._id.toString(),
    name: user.name,
    headline: user.headline,
    bio: user.bio,
    avatarUrl: user.avatarUrl ?? null,
    courseCount: courses.length,
    courses: courses.map(toSummary),
  };
}
