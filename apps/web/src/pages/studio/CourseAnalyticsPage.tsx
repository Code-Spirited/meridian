import { formatMoney } from '@meridian/shared';
import { DropOff } from '../../features/analytics/DropOff';
import { StatTile } from '../../features/analytics/StatTile';
import { WeeklyColumns } from '../../features/analytics/WeeklyColumns';
import { useCourseAnalytics } from '../../features/analytics/analytics.api';
import { usePageTitle } from '../../lib/usePageTitle';
import { useStudioCourseContext } from './StudioCourseLayout';

const count = (n: number) => n.toLocaleString();
/** "1 learner", "3 learners". */
const plural = (n: number, one: string, many: string) => `${count(n)} ${n === 1 ? one : many}`;

/** How a course is doing, from real records only. New courses show honest zeros and dashes. */
export function CourseAnalyticsPage() {
  const course = useStudioCourseContext();
  usePageTitle(`Analytics · ${course.title}`);
  const { data, isPending, isError } = useCourseAnalytics(course.id);

  if (isPending) return <div className="h-64 animate-pulse rounded-card bg-surface" aria-hidden />;
  if (isError || !data) return <p className="text-danger">Couldn’t load the numbers. Try again.</p>;
  const { totals } = data;

  if (course.status !== 'published' && totals.enrollments === 0) {
    return (
      <div className="rounded-card border border-dashed border-line px-6 py-14 text-center">
        <p className="font-bold text-ink">No numbers yet</p>
        <p className="mt-1 text-muted">
          Once your course is published and learners enroll, you’ll see how it’s doing here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section aria-label="Totals" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile
          label="Learners"
          value={count(totals.enrollments)}
          hint={`${count(totals.activeLast30Days)} active in the last 30 days`}
        />
        <StatTile
          label="Completion rate"
          value={totals.completionRate === null ? '–' : `${totals.completionRate}%`}
          hint={`${count(totals.completions)} finished · ${plural(totals.certificates, 'certificate', 'certificates')}`}
        />
        <StatTile
          label="Average progress"
          value={totals.averageProgress === null ? '–' : `${totals.averageProgress}%`}
          hint="Across everyone enrolled"
        />
        <StatTile
          label="Revenue"
          value={formatMoney(totals.revenueCents, data.course.currency)}
          hint={
            totals.refundedCents > 0
              ? `After ${formatMoney(totals.refundedCents, data.course.currency)} refunded`
              : 'From paid orders'
          }
        />
        <StatTile
          label="Rating"
          value={totals.ratingAvg === null ? '–' : totals.ratingAvg.toFixed(1)}
          hint={
            totals.ratingCount ? plural(totals.ratingCount, 'review', 'reviews') : 'No reviews yet'
          }
        />
        <StatTile label="Questions asked" value={count(totals.questions)} hint="In lesson Q&A" />
      </section>

      <section
        className="rounded-card bg-surface p-6 shadow-card sm:p-8"
        aria-labelledby="weekly-title"
      >
        <h2 id="weekly-title" className="text-lg font-bold tracking-tight text-ink">
          New learners per week
        </h2>
        <p className="mt-1 mb-6 text-sm text-muted">The last 12 weeks, Monday to Sunday (UTC).</p>
        <WeeklyColumns weeks={data.enrollmentsByWeek} />
      </section>

      <section
        className="rounded-card bg-surface p-6 shadow-card sm:p-8"
        aria-labelledby="dropoff-title"
      >
        <h2 id="dropoff-title" className="text-lg font-bold tracking-tight text-ink">
          How far learners get
        </h2>
        <p className="mt-1 mb-6 text-sm text-muted">
          Share of your {plural(totals.enrollments, 'learner', 'learners')} who completed each
          lesson. A sudden drop shows which lesson to improve.
        </p>
        {totals.enrollments === 0 ? (
          <p className="text-sm text-muted">This fills in as learners make progress.</p>
        ) : (
          <DropOff lessons={data.lessons} enrollments={totals.enrollments} />
        )}
      </section>
    </div>
  );
}
