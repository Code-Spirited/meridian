import { formatMoney } from '@meridian/shared';
import { StatTile } from '../../features/analytics/StatTile';
import { useAdminOverview } from '../../features/analytics/analytics.api';
import { usePageTitle } from '../../lib/usePageTitle';

const n = (value: number) => value.toLocaleString();
/** "512 KB", "1.4 GB". */
function formatBytes(bytes: number): string {
  const units = ['bytes', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toLocaleString(undefined, { maximumFractionDigits: 1 })} ${units[unit]}`;
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-3">{children}</div>
    </section>
  );
}

/** The whole platform at a glance, for admins. */
export function AdminOverviewPage() {
  usePageTitle('Overview');
  const { data, isPending, isError } = useAdminOverview();
  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-12">
      <p className="text-sm font-semibold text-accent-text">Admin</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">Overview</h1>
      <p className="mt-2 text-muted">Live numbers from the database.</p>
      {isPending ? (
        <div className="mt-8 h-64 animate-pulse rounded-card bg-surface" aria-hidden />
      ) : isError || !data ? (
        <p className="mt-8 text-danger">Couldn’t load the numbers. Try again.</p>
      ) : (
        <div className="mt-8 space-y-8">
          <Group title="People">
            <StatTile label="Accounts" value={n(data.users.total)} />
            <StatTile label="New in the last 30 days" value={n(data.users.newLast30Days)} />
            <StatTile label="Instructors" value={n(data.users.instructors)} />
          </Group>
          <Group title="Courses">
            <StatTile label="Published" value={n(data.courses.published)} />
            <StatTile label="Waiting for review" value={n(data.courses.inReview)} />
            <StatTile
              label="Drafts"
              value={n(data.courses.drafts)}
              hint="Including ones sent back"
            />
          </Group>
          <Group title="Learning">
            <StatTile label="Enrollments" value={n(data.learning.enrollments)} />
            <StatTile label="Courses completed" value={n(data.learning.completions)} />
            <StatTile label="Certificates" value={n(data.learning.certificates)} />
          </Group>
          <Group title="Money and community">
            <StatTile
              label="Revenue"
              value={formatMoney(data.revenue.netCents, data.currency)}
              hint={`${n(data.revenue.paidOrders)} paid orders · ${formatMoney(data.revenue.refundedCents, data.currency)} refunded`}
            />
            <StatTile
              label="Reviews"
              value={n(data.community.reviews)}
              hint={`${n(data.community.questions)} lesson questions`}
            />
            <StatTile
              label="File storage used"
              value={`${Math.round((data.storage.usedBytes / data.storage.budgetBytes) * 100)}%`}
              hint={`${formatBytes(data.storage.usedBytes)} of ${formatBytes(data.storage.budgetBytes)}; uploads stop at the limit`}
            />
            <StatTile
              label="Tutor questions today"
              value={n(data.tutor.questionsToday)}
              hint="Resets at midnight UTC"
            />
          </Group>
        </div>
      )}
    </div>
  );
}
