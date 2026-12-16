import { ArrowLeft, Eye } from 'lucide-react';
import { Link, NavLink, Outlet, useOutletContext, useParams } from 'react-router';
import type { StudioCourse } from '@meridian/shared';
import { StatusBadge } from '../../components/course/StatusBadge';
import { buttonStyles } from '../../components/ui/button';
import { FullPageLoader } from '../../components/ui/loader';
import { useStudioCourse } from '../../features/studio/studio.api';
import { cn } from '../../lib/cn';
import { usePageTitle } from '../../lib/usePageTitle';
import { NotFoundPage } from '../NotFoundPage';

/** The course editor's frame: title, status, preview link and the three tabs. */
export function StudioCourseLayout() {
  const { courseId = '' } = useParams();
  const { data: course, isPending } = useStudioCourse(courseId);
  usePageTitle(course ? `${course.title} · Studio` : 'Studio');

  if (isPending) return <FullPageLoader />;
  if (!course) return <NotFoundPage />;
  const incomplete = course.checklist.filter((c) => !c.ok).length;

  const tabs = [
    { to: 'details', label: 'Details' },
    { to: 'curriculum', label: 'Curriculum' },
    { to: 'analytics', label: 'Analytics' },
    {
      to: 'publish',
      label:
        incomplete > 0 && course.status !== 'published'
          ? `Publish (${incomplete} to do)`
          : 'Publish',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      <Link
        to="/studio"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden /> All courses
      </Link>
      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <StatusBadge status={course.status} />
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-balance text-ink">
            {course.title}
          </h1>
        </div>
        {/* Opens the real player in "staff" mode: every lesson, nothing saved. */}
        <Link
          to={`/learn/${course.slug}`}
          className={buttonStyles('secondary')}
          target="_blank"
          rel="noopener"
        >
          <Eye className="size-4" aria-hidden /> Preview as a learner
        </Link>
      </header>
      <nav
        aria-label="Course editor"
        className="mt-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line"
      >
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              cn(
                '-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-semibold transition-colors',
                isActive
                  ? 'border-accent text-ink'
                  : 'border-transparent text-muted hover:text-ink',
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-8">
        <Outlet context={course} />
      </div>
    </div>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStudioCourseContext() {
  return useOutletContext<StudioCourse>();
}
