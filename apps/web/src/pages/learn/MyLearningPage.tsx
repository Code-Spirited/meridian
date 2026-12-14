import { Link } from 'react-router';
import { useState } from 'react';
import { buttonStyles } from '../../components/ui/button';
import { CourseCardSkeleton, CourseGrid } from '../../components/course/CourseCard';
import { ContinueCard } from '../../features/learning/ContinueCard';
import { useLearningStats, useMyCourses } from '../../features/learning/learning.api';
import { MyCourseCard } from '../../features/learning/MyCourseCard';
import { StatTiles } from '../../features/learning/StatTiles';
import { cn } from '../../lib/cn';
import { usePageTitle } from '../../lib/usePageTitle';

const filters = [
  { key: 'all', label: 'All' },
  { key: 'progress', label: 'In progress' },
  { key: 'done', label: 'Completed' },
] as const;

export function MyLearningPage() {
  usePageTitle('My Learning');
  const { data: courses, isPending } = useMyCourses();
  const { data: stats } = useLearningStats();
  const [filter, setFilter] = useState<(typeof filters)[number]['key']>('all');

  const inProgress = courses?.filter((c) => c.enrollment.percent < 100) ?? [];
  const visible =
    courses?.filter((c) =>
      filter === 'all'
        ? true
        : filter === 'done'
          ? c.enrollment.percent === 100
          : c.enrollment.percent < 100,
    ) ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-5 py-10 sm:px-8 sm:py-12">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">My Learning</h1>
        <p className="mt-2 text-muted">Your courses, your progress, and where to pick up.</p>
      </header>

      {stats && <StatTiles stats={stats} />}

      {isPending ? (
        <CourseGrid>
          {[0, 1, 2].map((i) => (
            <CourseCardSkeleton key={i} />
          ))}
        </CourseGrid>
      ) : !courses || courses.length === 0 ? (
        <div className="rounded-card border border-dashed border-line px-6 py-16 text-center">
          <p className="text-lg font-bold text-ink">You haven’t started a course yet</p>
          <p className="mx-auto mt-2 max-w-sm text-muted">
            Pick one of the free starter courses. Your progress will appear here.
          </p>
          <Link to="/explore" className={cn(buttonStyles('primary'), 'mt-6')}>
            Explore courses
          </Link>
        </div>
      ) : (
        <>
          {inProgress[0] && <ContinueCard item={inProgress[0]} />}
          <section aria-labelledby="my-courses-title" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 id="my-courses-title" className="text-2xl font-bold tracking-tight text-ink">
                My courses
              </h2>
              <div
                className="flex rounded-full bg-surface-2 p-1"
                role="group"
                aria-label="Show courses"
              >
                {filters.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={filter === f.key}
                    onClick={() => setFilter(f.key)}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-sm font-semibold transition-colors',
                      filter === f.key
                        ? 'bg-surface text-ink shadow-card'
                        : 'text-muted hover:text-ink',
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            {visible.length === 0 ? (
              <p className="text-muted">
                {filter === 'done'
                  ? 'No completed courses yet. You’re on your way.'
                  : 'Nothing in progress right now.'}
              </p>
            ) : (
              <CourseGrid>
                {visible.map((item) => (
                  <MyCourseCard key={item.course.id} item={item} />
                ))}
              </CourseGrid>
            )}
          </section>
        </>
      )}
    </div>
  );
}
