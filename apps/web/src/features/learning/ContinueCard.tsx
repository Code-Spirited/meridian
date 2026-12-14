import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import type { MyCourse } from '@meridian/shared';
import { cn } from '../../lib/cn';
import { buttonStyles } from '../../components/ui/button';

/** The one dark card on the page (reference design 1): pick up exactly where you stopped. */
export function ContinueCard({ item, className }: { item: MyCourse; className?: string }) {
  const { course, enrollment, nextLesson, completedLessonCount } = item;
  const href = nextLesson ? `/learn/${course.slug}/${nextLesson.id}` : `/learn/${course.slug}`;
  return (
    <section
      aria-labelledby="continue-title"
      className={cn(
        'relative flex flex-col overflow-hidden rounded-card bg-linear-to-br from-feature-from to-feature-to p-6 text-white shadow-float sm:p-8',
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute -top-16 -right-16 size-56 rounded-full bg-accent/25 blur-3xl"
      />
      <div className="relative flex flex-1 flex-col">
        <p className="text-xs font-semibold tracking-wide text-accent uppercase">
          Continue learning
        </p>
        <h2 id="continue-title" className="mt-3 text-xl font-bold tracking-tight text-balance">
          {course.title}
        </h2>
        {nextLesson && <p className="mt-2 text-[15px] text-white/75">Next: {nextLesson.title}</p>}
        <div className="mt-6 flex items-center gap-3">
          <div
            className="h-2 flex-1 rounded-full bg-white/15"
            role="progressbar"
            aria-label={`${course.title} progress`}
            aria-valuenow={enrollment.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${enrollment.percent}%` }}
            />
          </div>
          <span className="text-sm font-semibold tabular-nums">{enrollment.percent}%</span>
        </div>
        <p className="mt-2 text-[13px] text-white/60">
          {completedLessonCount} of {course.lessonCount} lessons done
        </p>
        <div className="mt-6 lg:mt-auto lg:pt-6">
          <Link to={href} className={buttonStyles('primary')}>
            {enrollment.percent > 0 ? 'Resume' : 'Start'}{' '}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
