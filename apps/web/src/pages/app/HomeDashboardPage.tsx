import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  MailWarning,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router';
import type { LearningStats, MyCourse } from '@meridian/shared';
import { AnimatedNumber } from '../../components/motion/AnimatedNumber';
import { buttonStyles } from '../../components/ui/button';
import { useMe } from '../../features/auth/auth.api';
import { ResendVerificationButton } from '../../features/auth/ResendVerificationButton';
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

/** One encouraging line, chosen from the learner's real activity. */
function encouragement(stats: LearningStats | undefined, hasCourse: boolean): string {
  if (!stats || (!hasCourse && stats.lessonsCompleted === 0))
    return 'Every expert started as a beginner. Pick a course and take the first step today.';
  if (stats.activeToday && stats.streakDays > 1)
    return `You’ve learned today and kept a ${stats.streakDays}-day streak going. Brilliant.`;
  if (stats.activeToday) return 'You’ve already learned something today. Keep the momentum going!';
  if (stats.streakDays > 0)
    return `One lesson today keeps your ${stats.streakDays}-day streak alive.`;
  return 'Ready for today’s lesson? A few focused minutes add up fast.';
}

/* ─── Stats ─────────────────────────────────────────────────────────────── */

function Stat({
  icon: Icon,
  label,
  value,
  unit,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  unit?: string;
  tone: string;
}) {
  return (
    <div className="flex flex-col items-start gap-3 px-4 py-5 sm:flex-row sm:items-center sm:gap-4 sm:px-6">
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', tone)}>
        <Icon className="size-5" strokeWidth={1.9} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="eyebrow text-[11px] text-muted sm:text-[12px]">{label}</p>
        <p className="mt-1 font-display text-[28px] leading-none font-semibold text-ink tabular-nums">
          <AnimatedNumber value={value} />
          {unit && <span className="ml-1 font-sans text-sm font-medium text-muted">{unit}</span>}
        </p>
      </div>
    </div>
  );
}

function StatsStrip({ stats }: { stats: LearningStats }) {
  return (
    <section
      aria-label="Your learning so far"
      className="grid grid-cols-2 divide-line rounded-card border border-line bg-surface max-xl:[&>*:nth-child(-n+2)]:border-b max-xl:[&>*:nth-child(odd)]:border-r xl:grid-cols-4 xl:divide-x"
    >
      <Stat
        icon={Flame}
        label="Day streak"
        value={stats.streakDays}
        unit={stats.streakDays === 1 ? 'day' : 'days'}
        tone="bg-[#fff0ea] text-ember dark:bg-[#3a1e14]"
      />
      <Stat
        icon={CheckCircle2}
        label="Lessons done"
        value={stats.lessonsCompleted}
        tone="bg-success-soft text-success"
      />
      <Stat
        icon={Clock}
        label="Time learning"
        value={stats.minutesLearned}
        unit="min"
        tone="bg-accent-soft text-accent-text"
      />
      <Stat
        icon={Award}
        label="Courses finished"
        value={stats.coursesCompleted}
        tone="bg-sun-soft text-[#a35f00] dark:text-accent"
      />
    </section>
  );
}

/* ─── Right column ──────────────────────────────────────────────────────── */

type SetupStep = { done: boolean; title: string; detail: string; action?: React.ReactNode };

function SetupCard({ steps }: { steps: SetupStep[] }) {
  const completed = steps.filter((s) => s.done).length;
  return (
    <section
      aria-labelledby="setup-title"
      className="rounded-card border border-line bg-surface p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="setup-title" className="text-xl font-semibold tracking-tight text-ink">
          Finish setting up
        </h2>
        <span className="font-mono text-[13px] text-muted">
          {completed}/{steps.length}
        </span>
      </div>
      <div
        className="mt-4 h-1.5 rounded-full bg-surface-2"
        role="progressbar"
        aria-label="Account setup progress"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={completed}
      >
        <div
          className="h-full rounded-full bg-success transition-[width] duration-500"
          style={{ width: `${(completed / steps.length) * 100}%` }}
        />
      </div>
      <ol className="mt-5 space-y-4">
        {steps.map((step) => (
          <li key={step.title} className="flex items-start gap-3">
            <span
              className={cn(
                'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2',
                step.done ? 'border-success bg-success text-white dark:text-bg' : 'border-line',
              )}
            >
              {step.done && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
              <span className="sr-only">{step.done ? 'Done:' : 'To do:'}</span>
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn('text-[15px] font-semibold', step.done ? 'text-muted' : 'text-ink')}>
                {step.title}
              </p>
              <p className="text-sm text-muted">{step.detail}</p>
              {step.action && <div className="mt-2.5">{step.action}</div>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Today's nudge: real streak data, and a direct link to the next lesson. */
function TodayCard({ stats, next }: { stats: LearningStats | undefined; next?: MyCourse }) {
  const active = stats?.activeToday ?? false;
  const href = next?.nextLesson ? `/learn/${next.course.slug}/${next.nextLesson.id}` : '/courses';
  return (
    <section
      aria-labelledby="today-title"
      className="relative flex flex-col overflow-hidden rounded-card border border-line bg-surface p-6 sm:p-7"
    >
      <div
        aria-hidden
        className="absolute -top-20 -right-20 size-48 rounded-full bg-accent/25 blur-3xl"
      />
      <div className="relative flex flex-1 flex-col">
        <p className="eyebrow text-muted">Today</p>
        <h2 id="today-title" className="mt-2 text-xl font-semibold tracking-tight text-ink">
          {active ? 'Goal reached. Nice work!' : 'One lesson a day'}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {active
            ? 'You learned something today. Come back tomorrow to grow your streak.'
            : 'Small, steady steps build real skills. One short lesson is all it takes today.'}
        </p>
        {/* The current week at a glance: today is lit when you've learned. */}
        <div className="mt-5 flex items-center gap-2" aria-hidden>
          {Array.from({ length: 7 }, (_, i) => {
            const fromEnd = 6 - i; // 0 = today
            const lit =
              fromEnd === 0 ? active : fromEnd <= (stats?.streakDays ?? 0) - (active ? 1 : 0);
            return (
              <span
                key={i}
                className={cn(
                  'h-2 flex-1 rounded-full',
                  lit ? 'bg-linear-to-r from-accent to-ember' : 'bg-surface-2',
                  fromEnd === 0 &&
                    !active &&
                    'ring-2 ring-accent/50 ring-offset-2 ring-offset-surface',
                )}
              />
            );
          })}
        </div>
        <p className="mt-2 font-mono text-[11px] text-muted">
          {stats
            ? `Best streak: ${stats.longestStreak} ${stats.longestStreak === 1 ? 'day' : 'days'}`
            : '\u00a0'}
        </p>
        <div className="mt-auto pt-6">
          <Link to={href} className={buttonStyles('secondary')}>
            {!next?.nextLesson ? 'Find a course' : active ? 'Keep going' : 'Do today’s lesson'}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Other courses in progress, as compact rows. */
function InProgressList({ items }: { items: MyCourse[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="in-progress-title">
      <div className="flex items-end justify-between">
        <h2 id="in-progress-title" className="text-xl font-semibold tracking-tight text-ink">
          Also in progress
        </h2>
        <Link to="/learn" className="text-sm font-semibold text-accent-text hover:underline">
          My Learning
        </Link>
      </div>
      <ul className="mt-4 divide-y divide-line rounded-card border border-line bg-surface">
        {items.map(({ course, enrollment }) => (
          <li key={course.id}>
            <Link
              to={`/learn/${course.slug}`}
              className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{course.title}</p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${enrollment.percent}%` }}
                  />
                </div>
              </div>
              <span className="font-mono text-[13px] text-muted tabular-nums">
                {enrollment.percent}%
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function StartCard() {
  return (
    <section className="relative isolate flex flex-col overflow-hidden rounded-[var(--radius-panel)] bg-linear-to-br from-feature-from via-feature-via to-feature-to p-8 text-white shadow-float sm:p-10">
      <div
        aria-hidden
        className="absolute -right-24 -bottom-32 -z-10 size-80 rounded-full bg-accent/30 blur-3xl"
      />
      <Compass className="size-7 text-[#ffd27a]" aria-hidden />
      <h2 className="mt-5 text-[30px] leading-tight font-semibold tracking-[-0.01em]">
        Your first course is waiting
      </h2>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/80">
        Start free with short lessons and quizzes that explain every answer. Pick the skill you’re
        most curious about, and go.
      </p>
      <Link to="/courses" className={cn(buttonStyles('primary'), 'mt-8 self-start')}>
        Explore courses <ArrowRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}

/* ─── Page ──────────────────────────────────────────────────────────────── */

/** The signed-in home: today's greeting, real progress numbers, and where to go next. */
export function HomeDashboardPage() {
  usePageTitle('Home');
  const { data: user } = useMe();
  const { data: myCourses } = useMyCourses(Boolean(user));
  const { data: stats } = useLearningStats(Boolean(user));
  if (!user) return null;

  const active = (myCourses ?? []).filter((c) => c.enrollment.percent < 100);
  const [current, ...others] = active;
  const firstName = user.name.split(/\s+/)[0];
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const steps: SetupStep[] = [
    {
      done: user.emailVerified,
      title: 'Confirm your email',
      detail: user.emailVerified ? 'Confirmed.' : `We sent a link to ${user.email}.`,
      action: user.emailVerified ? undefined : (
        <ResendVerificationButton variant="secondary" size="sm" />
      ),
    },
    {
      done: Boolean(user.headline && user.bio),
      title: 'Introduce yourself',
      detail: 'Add a headline and a short bio to your profile.',
      action:
        user.headline && user.bio ? undefined : (
          <Link to="/settings/profile" className={buttonStyles('secondary', 'sm')}>
            Edit profile
          </Link>
        ),
    },
  ];
  const setupDone = steps.every((s) => s.done);

  return (
    <div className="page-frame space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow text-muted">{today}</p>
          <h1 className="mt-3 text-[38px] leading-[1.05] font-semibold tracking-[-0.02em] text-ink sm:text-[48px]">
            {greeting()}, <span className="text-accent-text">{firstName}</span>
          </h1>
          <p className="mt-3 max-w-xl text-[17px] text-muted">
            {encouragement(stats, Boolean(current))}
          </p>
        </div>
      </header>

      {!user.emailVerified && (
        <div className="flex flex-col gap-4 rounded-card border border-warning/30 bg-warning-soft p-5 sm:flex-row sm:items-center sm:justify-between">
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

      {stats && <StatsStrip stats={stats} />}

      {/* Row 1: the two main cards, side by side and always the same height. */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        {current ? <ContinueCard item={current} /> : <StartCard />}
        <TodayCard stats={stats} next={current} />
      </div>

      {/* Row 2 (only when there is something to show): other courses and account setup. */}
      {(others.length > 0 || !setupDone) && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
          {others.length > 0 && (
            <div className={cn(setupDone && 'xl:col-span-2')}>
              <InProgressList items={others.slice(0, 3)} />
            </div>
          )}
          {!setupDone && (
            <div className={cn(others.length === 0 && 'xl:col-span-2')}>
              <SetupCard steps={steps} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
