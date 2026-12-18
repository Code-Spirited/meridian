import { ArrowRight, FileText, ListChecks, PlayCircle } from 'lucide-react';
import { Link } from 'react-router';
import type { MyCourse } from '@meridian/shared';
import { CourseCover } from '../../components/course/CourseCover';
import { buttonStyles } from '../../components/ui/button';
import { cn } from '../../lib/cn';
import { plural } from '../../lib/plural';

const lessonIcon = { video: PlayCircle, article: FileText, quiz: ListChecks } as const;

/**
 * The one rich panel on the page: pick up exactly where you stopped.
 * Deep indigo with saffron details; the course's cover sits on the right on wide screens.
 */
export function ContinueCard({ item, className }: { item: MyCourse; className?: string }) {
  const { course, enrollment, nextLesson, completedLessonCount } = item;
  const href = nextLesson ? `/learn/${course.slug}/${nextLesson.id}` : `/learn/${course.slug}`;
  const NextIcon = nextLesson ? lessonIcon[nextLesson.type] : PlayCircle;
  return (
    <section
      aria-labelledby="continue-title"
      className={cn(
        '@container relative isolate overflow-hidden rounded-[var(--radius-panel)] bg-linear-to-br from-feature-from via-feature-via to-feature-to text-white shadow-float',
        className,
      )}
    >
      {/* Soft saffron "sunrise" glow in the corner. */}
      <div
        aria-hidden
        className="absolute -right-24 -bottom-32 -z-10 size-80 rounded-full bg-accent/30 blur-3xl"
      />
      <div className="grid @2xl:grid-cols-[1fr_auto]">
        <div className="flex flex-col p-6 sm:p-8">
          <p className="eyebrow text-[#ffd27a]">Continue learning</p>
          <h2
            id="continue-title"
            className="mt-3 text-[26px] leading-tight font-semibold tracking-[-0.01em] text-balance sm:text-[30px]"
          >
            {course.title}
          </h2>
          {nextLesson && (
            <p className="mt-4 flex items-start gap-2.5 text-[15px] text-white/80">
              <NextIcon className="mt-0.5 size-4 shrink-0 text-[#ffd27a]" aria-hidden />
              <span>
                <span className="text-white/75">Up next · </span>
                {nextLesson.title}
              </span>
            </p>
          )}

          <div className="mt-7">
            <div className="flex items-baseline justify-between text-[13px]">
              <span className="text-white/80">
                {completedLessonCount} of {plural(course.lessonCount, 'lesson')}
              </span>
              <span className="font-mono font-medium text-[#ffd27a] tabular-nums">
                {enrollment.percent}%
              </span>
            </div>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15"
              role="progressbar"
              aria-label={`${course.title} progress`}
              aria-valuenow={enrollment.percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-linear-to-r from-accent to-[#ffd873] shadow-[0_0_12px_rgb(255_178_30/0.7)]"
                style={{ width: `${Math.max(enrollment.percent, 2)}%` }}
              />
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-auto sm:pt-7">
            <Link to={href} className={buttonStyles('primary')}>
              {enrollment.percent > 0 ? 'Resume' : 'Start'}{' '}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              to={`/courses/${course.slug}`}
              className="inline-flex h-11 items-center rounded-xl px-4 text-[15px] font-semibold text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-accent"
            >
              Course outline
            </Link>
          </div>
        </div>

        {/* The cover, framed like a page laid on the panel. Decorative: the title is above. */}
        <div className="hidden w-[240px] p-6 pl-0 @2xl:block @3xl:w-[280px]">
          <div className="h-full overflow-hidden rounded-[6px] ring-1 ring-white/15">
            <CourseCover
              slug={course.slug}
              color={course.category.color}
              imageUrl={course.coverImageUrl}
              category={course.category.slug}
              centered
              className="rounded-none"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
