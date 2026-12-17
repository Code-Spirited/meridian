import { Check, Compass, Flame, MailWarning } from 'lucide-react';
import { Link } from 'react-router';
import { buttonStyles } from '../../components/ui/button';
import { useMe } from '../../features/auth/auth.api';
import { ResendVerificationButton } from '../../features/auth/ResendVerificationButton';
import { NewCourses } from '../../features/catalog/NewCourses';
import { ContinueCard } from '../../features/learning/ContinueCard';
import { useLearningStats, useMyCourses } from '../../features/learning/learning.api';
import { cn } from '../../lib/cn';
import { usePageTitle } from '../../lib/usePageTitle';

function greeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5) return 'Good evening';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/**
 * The signed-in home. In this phase it helps people finish setting up their account.
 * Course progress, "continue learning" and recommendations join it from Phase 2 onward.
 */
export function HomeDashboardPage() {
  usePageTitle('Home');
  const { data: user } = useMe();
  const { data: myCourses } = useMyCourses(Boolean(user));
  const { data: stats } = useLearningStats(Boolean(user));
  const current = myCourses?.find((c) => c.enrollment.percent < 100);
  if (!user) return null;

  const firstName = user.name.split(/\s+/)[0];
  const steps = [
    { done: true, title: 'Create your account', detail: 'Welcome to Meridian.' },
    {
      done: user.emailVerified,
      title: 'Confirm your email',
      detail: user.emailVerified ? 'Confirmed.' : `We sent a link to ${user.email}.`,
      action: user.emailVerified ? null : (
        <ResendVerificationButton variant="secondary" size="sm" />
      ),
    },
    {
      done: Boolean(user.headline && user.bio),
      title: 'Introduce yourself',
      detail: 'Add a headline and a short bio to your profile.',
      action:
        user.headline && user.bio ? null : (
          <Link to="/settings/profile" className={buttonStyles('secondary', 'sm')}>
            Edit profile
          </Link>
        ),
    },
  ];
  const completed = steps.filter((s) => s.done).length;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-5 py-10 sm:px-8 sm:py-12">
      <header className="relative">
        {stats && stats.streakDays > 0 && (
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[13px] font-semibold text-ink shadow-card sm:absolute sm:top-1 sm:right-0 sm:mb-0">
            <Flame className="size-4 text-ember" aria-hidden />
            {stats.streakDays}-day streak
          </p>
        )}
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {greeting()}, {firstName}
        </h1>
        <p className="mt-2 text-muted">Here’s where your learning comes together.</p>
      </header>

      {!user.emailVerified && (
        <div className="flex flex-col gap-4 rounded-card border border-warning/25 bg-warning/8 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <MailWarning className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
            <div>
              <p className="font-semibold text-ink">Please confirm your email</p>
              <p className="text-sm text-muted">
                Open the link we sent to <span className="font-medium text-ink">{user.email}</span>.
                It keeps your account recoverable. Not there? Check your spam folder.
              </p>
            </div>
          </div>
          <ResendVerificationButton variant="secondary" size="sm" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {completed === steps.length ? (
          // Once everything is done, the checklist steps aside: a finished to-do list is clutter.
          <section className="flex items-start gap-4 self-start rounded-card bg-surface p-6 shadow-card sm:p-8">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success-soft text-success">
              <Check className="size-5" strokeWidth={2.5} aria-hidden />
            </span>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-ink">Your account is ready</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Email confirmed and profile complete. You can update your details any time in{' '}
                <Link
                  to="/settings/profile"
                  className="font-semibold text-accent-text hover:underline"
                >
                  Settings
                </Link>
                .
              </p>
            </div>
          </section>
        ) : (
          <section
            aria-labelledby="setup-title"
            className="rounded-card bg-surface p-6 shadow-card sm:p-8"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 id="setup-title" className="text-lg font-bold tracking-tight text-ink">
                Set up your account
              </h2>
              <span className="text-sm font-semibold text-muted">
                {completed} of {steps.length}
              </span>
            </div>
            <div
              className="mt-4 h-2 rounded-full bg-surface-2"
              role="progressbar"
              aria-label="Account setup progress"
              aria-valuemin={0}
              aria-valuemax={steps.length}
              aria-valuenow={completed}
            >
              <div
                className="h-full rounded-full bg-ember transition-[width] duration-500"
                style={{ width: `${(completed / steps.length) * 100}%` }}
              />
            </div>
            <ol className="mt-6 divide-y divide-line">
              {steps.map((step) => (
                <li
                  key={step.title}
                  className="flex flex-wrap items-center gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <span
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-full border-2',
                      step.done
                        ? 'border-success bg-success text-white dark:text-bg'
                        : 'border-line',
                    )}
                  >
                    {step.done && <Check className="size-4" strokeWidth={3} aria-hidden />}
                    <span className="sr-only">{step.done ? 'Done:' : 'To do:'}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'font-semibold',
                        step.done ? 'text-muted line-through decoration-muted/40' : 'text-ink',
                      )}
                    >
                      {step.title}
                    </p>
                    <p className="text-sm text-muted">{step.detail}</p>
                  </div>
                  {step.action}
                </li>
              ))}
            </ol>
          </section>
        )}

        {current ? (
          <ContinueCard item={current} />
        ) : (
          <section className="relative flex flex-col overflow-hidden rounded-card bg-linear-to-br from-feature-from to-feature-to p-6 text-white shadow-float sm:p-8">
            <div
              aria-hidden
              className="absolute -top-16 -right-16 size-56 rounded-full bg-accent/25 blur-3xl"
            />
            <div className="relative flex flex-1 flex-col">
              <Compass className="size-6 text-accent" aria-hidden />
              <h2 className="mt-4 text-xl font-bold tracking-tight">Start with a free course</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-white/75">
                Short lessons and quizzes that explain every answer. Pick one that fits where you
                are today.
              </p>
              <Link
                to="/explore"
                className={cn(buttonStyles('primary'), 'mt-6 self-start lg:mt-auto')}
              >
                Explore courses
              </Link>
            </div>
          </section>
        )}
      </div>

      <section aria-labelledby="new-courses-title" className="pt-4">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 id="new-courses-title" className="text-2xl font-bold tracking-tight text-ink">
            New on Meridian
          </h2>
          <Link to="/explore" className="text-sm font-semibold text-accent-text hover:underline">
            See all
          </Link>
        </div>
        <NewCourses limit={3} />
      </section>
    </div>
  );
}
