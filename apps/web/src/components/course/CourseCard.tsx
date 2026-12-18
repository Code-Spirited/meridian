import { BookOpen, Clock, Star } from 'lucide-react';
import { Link } from 'react-router';
import { formatDuration, formatPrice, type CourseSummary } from '@meridian/shared';
import { useMe } from '../../features/auth/auth.api';
import { WishlistHeart } from '../../features/community/WishlistButton';
import { cn } from '../../lib/cn';
import { categoryStyle } from './category';
import { CourseCover } from './CourseCover';
import { plural } from '../../lib/plural';

const levelLabel = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
} as const;

/**
 * A course in a grid. The whole card is one link (one tab stop, a big target), and the
 * title is a real heading, so screen-reader users can jump from course to course.
 * The wishlist heart sits ON TOP of the card as a separate button: a button inside a link
 * is invalid HTML (one click would mean two things).
 */
export function CourseCard({
  course,
  headingLevel = 3,
}: {
  course: CourseSummary;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const { data: user } = useMe();
  return (
    <div className="relative">
      <Link
        to={`/courses/${course.slug}`}
        className="group relative flex h-full flex-col overflow-hidden rounded-card bg-surface shadow-card transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-float focus-visible:-translate-y-0.5"
      >
        {/* Free or paid, readable at a glance before anything else on the card. */}
        <span
          className={cn(
            'absolute top-3 left-3 z-10 rounded-full px-2.5 py-1 text-[12px] font-bold tracking-wide shadow-sm',
            course.priceCents === 0
              ? 'bg-white text-success'
              : 'bg-ink text-white dark:bg-white dark:text-[#0f1430]',
          )}
        >
          {course.priceCents === 0 ? 'FREE' : formatPrice(course.priceCents, course.currency)}
        </span>
        <CourseCover
          slug={course.slug}
          color={course.category.color}
          imageUrl={course.coverImageUrl}
          category={course.category.slug}
          className="rounded-none"
        />
        <div
          className="flex flex-1 flex-col px-5 pt-4 pb-5"
          style={categoryStyle(course.category.color)}
        >
          <p className="text-xs font-semibold text-(--cat-fg)">{course.category.name}</p>
          <div className="mt-2 flex gap-3">
            <span aria-hidden className="w-1 shrink-0 rounded-full bg-(--cat-fg) opacity-70" />
            <Heading className="text-[17px] leading-snug font-bold tracking-tight text-ink text-pretty">
              {course.title}
            </Heading>
          </div>
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{course.subtitle}</p>

          <div className="mt-auto pt-5">
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
              <li>{levelLabel[course.level]}</li>
              <li className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" aria-hidden />
                {formatDuration(course.totalDurationSec)}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <BookOpen className="size-3.5" aria-hidden />
                {plural(course.lessonCount, 'lesson')}
              </li>
            </ul>
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
              <p className="truncate text-[13px] text-muted">
                by <span className="font-medium text-ink">{course.instructor.name}</span>
              </p>
              <div className="flex items-center gap-3">
                {course.ratingCount > 0 && course.ratingAvg !== null && (
                  <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink">
                    <Star className="size-3.5 fill-accent text-accent" aria-hidden />
                    {course.ratingAvg.toFixed(1)}
                    <span className="sr-only"> out of 5, from {course.ratingCount} reviews</span>
                  </span>
                )}
                <span
                  className={cn(
                    'text-[15px] font-bold',
                    course.priceCents === 0 ? 'text-success' : 'text-ink',
                  )}
                >
                  {formatPrice(course.priceCents, course.currency)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Link>
      {user && <WishlistHeart course={course} className="absolute top-3 right-3" />}
    </div>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card bg-surface shadow-card" aria-hidden>
      <div className="aspect-video animate-pulse bg-surface-2" />
      <div className="space-y-3 px-5 pt-4 pb-5">
        <div className="h-3 w-24 animate-pulse rounded bg-surface-2" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-surface-2" />
        <div className="h-4 w-full animate-pulse rounded bg-surface-2" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-surface-2" />
      </div>
    </div>
  );
}

export function CourseGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}
