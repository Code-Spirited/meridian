import {
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Globe,
  ListChecks,
  FlaskConical,
  Lock,
  PlayCircle,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { formatDuration, formatPrice, type CourseDetail, type LessonType } from '@meridian/shared';
import { categoryStyle, CategoryTag } from '../../components/course/category';
import { CourseCover } from '../../components/course/CourseCover';
import { Avatar } from '../../components/ui/avatar';
import { Button, buttonStyles } from '../../components/ui/button';
import { FullPageLoader, Spinner } from '../../components/ui/loader';
import { Markdown } from '../../components/ui/markdown';
import { useMe } from '../../features/auth/auth.api';
import { ReviewsSection } from '../../features/community/ReviewsSection';
import { WishlistToggleButton } from '../../features/community/WishlistButton';
import { Stars } from '../../components/ui/stars';
import { useCourse } from '../../features/catalog/catalog.api';
import { useEnroll, usePlayerOutline } from '../../features/learning/learning.api';
import { useBuyCourse, useConfig } from '../../features/payments/payments.api';
import { ApiRequestError } from '../../lib/api';
import { cn } from '../../lib/cn';
import { usePageTitle } from '../../lib/usePageTitle';
import { NotFoundPage } from '../NotFoundPage';
import { plural } from '../../lib/plural';

const lessonIcon: Record<LessonType, LucideIcon> = {
  video: PlayCircle,
  article: FileText,
  quiz: ListChecks,
};
const lessonTypeLabel: Record<LessonType, string> = {
  video: 'Video',
  article: 'Reading',
  quiz: 'Quiz',
};
const levelLabel = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
} as const;
const languageName = (code: string) =>
  new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code;
const monthYear = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="text-2xl font-bold tracking-tight text-ink">{title}</h2>
      {children}
    </section>
  );
}

/** The curriculum: sections that open and close. The first one starts open. */
function Curriculum({ course }: { course: CourseDetail }) {
  const { data: user } = useMe();
  const enrolled = Boolean(usePlayerOutline(course.slug, Boolean(user)).data?.enrollment);
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(course.sections[0] ? [course.sections[0].id] : []),
  );
  const allOpen = open.size === course.sections.length;
  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p>
          {plural(course.sections.length, 'section')} · {plural(course.lessonCount, 'lesson')} ·{' '}
          {formatDuration(course.totalDurationSec)} total
        </p>
        <button
          type="button"
          className="font-semibold text-accent-text hover:underline"
          onClick={() => setOpen(allOpen ? new Set() : new Set(course.sections.map((s) => s.id)))}
        >
          {allOpen ? 'Collapse all' : 'Expand all'}
        </button>
      </div>
      <div className="overflow-hidden rounded-card border border-line bg-surface">
        {course.sections.map((section, index) => {
          const isOpen = open.has(section.id);
          const panelId = `section-${section.id}`;
          return (
            <div key={section.id} className={cn(index > 0 && 'border-t border-line')}>
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggle(section.id)}
                  className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-2 sm:px-6"
                >
                  <ChevronDown
                    className={cn(
                      'size-4 shrink-0 text-muted transition-transform',
                      isOpen ? 'rotate-0' : '-rotate-90',
                    )}
                    aria-hidden
                  />
                  <span className="flex-1 font-semibold text-ink">
                    <span className="mr-2 text-muted">{index + 1}.</span>
                    {section.title}
                  </span>
                  <span className="shrink-0 text-[13px] text-muted">
                    {plural(section.lessons.length, 'lesson')} ·{' '}
                    {formatDuration(section.durationSec)}
                  </span>
                </button>
              </h3>
              {isOpen && (
                <ul id={panelId} className="border-t border-line/70 pb-2">
                  {section.lessons.map((lesson) => {
                    const Icon = lessonIcon[lesson.type];
                    return (
                      <li
                        key={lesson.id}
                        className="flex items-center gap-4 px-5 py-3 sm:px-6 sm:pl-14"
                      >
                        <Icon className="size-4 shrink-0 text-muted" aria-hidden />
                        <span className="sr-only">{lessonTypeLabel[lesson.type]}:</span>
                        {/* Lessons you can open (free previews, or every lesson once enrolled) are links. */}
                        {lesson.isPreview || enrolled ? (
                          <Link
                            to={`/learn/${course.slug}/${lesson.id}`}
                            className="flex-1 text-[15px] text-ink underline decoration-line underline-offset-4 hover:decoration-accent-text"
                          >
                            {lesson.title}
                          </Link>
                        ) : (
                          <span className="flex-1 text-[15px] text-ink">{lesson.title}</span>
                        )}
                        {lesson.isPreview && !enrolled && (
                          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent-text">
                            Free preview
                          </span>
                        )}
                        <span className="w-14 shrink-0 text-right text-[13px] text-muted tabular-nums">
                          {formatDuration(lesson.durationSec)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Shown while Razorpay runs in test mode, so nobody wonders whether they'll be charged. */
function TestModeNote() {
  return (
    <div className="mt-4 rounded-xl border border-accent/40 bg-accent-soft px-4 py-3 text-[13px] leading-relaxed text-ink">
      <p className="flex items-center gap-1.5 font-semibold">
        <FlaskConical className="size-4 text-accent-text" aria-hidden /> Test mode: no real money is
        charged
      </p>
      <p className="mt-1 text-muted">
        Choose <span className="font-medium text-ink">Cards</span> and use any card from{' '}
        <a
          href="https://razorpay.com/docs/payments/payments/test-card-details/"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-ink underline underline-offset-4"
        >
          Razorpay’s test card list
          <span className="sr-only"> (opens Razorpay’s website)</span>
        </a>
        , any future expiry date and any 3-digit CVV, then press{' '}
        <span className="font-medium text-ink">Success</span> on the practice bank page. Real cards
        are refused in test mode.
      </p>
    </div>
  );
}

/** The main action for this course, depending on who is looking. */
function EnrollAction({ course }: { course: CourseDetail }) {
  const { data: user } = useMe();
  const navigate = useNavigate();
  const outline = usePlayerOutline(course.slug, Boolean(user));
  const enroll = useEnroll(course.slug);
  const enrollment = outline.data?.enrollment ?? null;
  const { data: config } = useConfig();
  const buy = useBuyCourse(course.slug);

  if (course.priceCents > 0 && !enrollment && !(user && outline.isPending)) {
    if (!config?.paymentsEnabled) {
      // Payments need Razorpay keys on the server; without them, say so instead of failing.
      return (
        <>
          <Button size="lg" className="mt-4 w-full" disabled aria-describedby="buy-note">
            Purchasing opens soon
          </Button>
          <p id="buy-note" className="mt-3 text-[13px] text-muted">
            Paid courses can be bought once payments are switched on.
          </p>
        </>
      );
    }
    if (!user) {
      return (
        <>
          <Link
            to={`/signup?next=${encodeURIComponent(`/courses/${course.slug}`)}`}
            className={cn(buttonStyles('primary', 'lg'), 'mt-4 w-full')}
          >
            Buy for {formatPrice(course.priceCents, course.currency)}
          </Link>
          <p className="mt-3 text-[13px] text-muted">
            Create a free account first. It takes a minute.
          </p>
          {config.paymentsMode === 'test' && <TestModeNote />}
        </>
      );
    }
    return (
      <>
        <Button
          size="lg"
          className="mt-4 w-full"
          disabled={buy.isPending}
          onClick={() =>
            buy.mutate(undefined, {
              onSuccess: (order) => {
                if (!order) {
                  toast('Payment cancelled. You haven’t been charged.');
                  return;
                }
                toast.success(`You’re enrolled in ${course.title}`);
                navigate(`/learn/${course.slug}`);
              },
              onError: (e) =>
                toast.error(
                  e instanceof ApiRequestError
                    ? e.message
                    : e instanceof Error
                      ? e.message
                      : 'Couldn’t complete the payment.',
                ),
            })
          }
        >
          {buy.isPending && <Spinner />}
          Buy for {formatPrice(course.priceCents, course.currency)}
        </Button>
        <p className="mt-3 flex items-center gap-1.5 text-[13px] text-muted">
          <Lock className="size-3.5" aria-hidden /> Secure payment by Razorpay. Card and UPI details
          never reach Meridian.
        </p>
        {config.paymentsMode === 'test' && <TestModeNote />}
      </>
    );
  }
  if (!user) {
    return (
      <>
        <Link
          to={`/signup?next=${encodeURIComponent(`/courses/${course.slug}`)}`}
          className={cn(buttonStyles('primary', 'lg'), 'mt-4 w-full')}
        >
          Enroll for free
        </Link>
        <p className="mt-3 text-[13px] text-muted">
          Create a free account to enroll. It takes a minute.
        </p>
      </>
    );
  }
  if (outline.isPending)
    return <div className="mt-4 h-13 animate-pulse rounded-full bg-surface-2" aria-hidden />;
  if (enrollment) {
    return (
      <>
        <div className="mt-4 flex items-center gap-3">
          <div
            className="h-2 flex-1 rounded-full bg-surface-2"
            role="progressbar"
            aria-label="Your progress"
            aria-valuenow={enrollment.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-ember"
              style={{ width: `${enrollment.percent}%` }}
            />
          </div>
          <span className="text-sm font-semibold text-ink tabular-nums">{enrollment.percent}%</span>
        </div>
        <Link
          to={`/learn/${course.slug}`}
          className={cn(buttonStyles('primary', 'lg'), 'mt-4 w-full')}
        >
          {enrollment.completedAt
            ? 'Review course'
            : enrollment.percent > 0
              ? 'Continue learning'
              : 'Start learning'}
        </Link>
      </>
    );
  }
  return (
    <Button
      size="lg"
      className="mt-4 w-full"
      disabled={enroll.isPending}
      onClick={() =>
        enroll.mutate(undefined, {
          onSuccess: () => {
            toast.success(`You’re enrolled in ${course.title}`);
            navigate(`/learn/${course.slug}`);
          },
          onError: (e) =>
            toast.error(e instanceof ApiRequestError ? e.message : 'Couldn’t enroll. Try again.'),
        })
      }
    >
      {enroll.isPending && <Spinner />}
      Enroll for free
    </Button>
  );
}

function EnrollCard({ course }: { course: CourseDetail }) {
  const lessons = course.sections.flatMap((s) => s.lessons);
  const counts = {
    reading: lessons.filter((l) => l.type === 'article').length,
    quiz: lessons.filter((l) => l.type === 'quiz').length,
    video: lessons.filter((l) => l.type === 'video').length,
  };
  const includes = [
    { icon: Clock, text: `${formatDuration(course.totalDurationSec)} of learning` },
    counts.video > 0 && {
      icon: PlayCircle,
      text: `${counts.video} video ${counts.video === 1 ? 'lesson' : 'lessons'}`,
    },
    counts.reading > 0 && {
      icon: FileText,
      text: `${counts.reading} reading ${counts.reading === 1 ? 'lesson' : 'lessons'}`,
    },
    counts.quiz > 0 && {
      icon: ListChecks,
      text: `${counts.quiz} ${counts.quiz === 1 ? 'quiz' : 'quizzes'} with explanations`,
    },
    { icon: BarChart3, text: `${levelLabel[course.level]} level` },
  ].filter(Boolean) as { icon: LucideIcon; text: string }[];

  return (
    <div className="rounded-card bg-surface p-4 shadow-float">
      <CourseCover
        slug={course.slug}
        color={course.category.color}
        imageUrl={course.coverImageUrl}
        category={course.category.slug}
      />
      <div className="px-2 pt-5 pb-2">
        <p
          className={cn(
            'text-3xl font-bold tracking-tight',
            course.priceCents === 0 ? 'text-success' : 'text-ink',
          )}
        >
          {formatPrice(course.priceCents, course.currency)}
        </p>
        <EnrollAction course={course} />
        <div className="mt-2">
          <WishlistToggleButton course={course} />
        </div>
        <h2 className="mt-6 text-sm font-semibold text-ink">This course includes</h2>
        <ul className="mt-3 space-y-2.5">
          {includes.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-sm text-muted">
              <Icon className="size-4 shrink-0" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function CoursePage() {
  const { slug = '' } = useParams();
  const { data: course, isPending, error } = useCourse(slug);
  usePageTitle(course?.title ?? 'Course');

  if (isPending) return <FullPageLoader />;
  if (error instanceof ApiRequestError && error.status === 404) return <NotFoundPage />;
  if (!course) return <NotFoundPage />;

  return (
    <article className="mx-auto grid max-w-7xl gap-x-12 gap-y-10 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_380px] lg:py-14">
      {/* Order on phones: header → enroll card → details. On large screens the card sits
          in its own column and stays in view while scrolling ("sticky"). */}
      <header
        className="min-w-0 lg:col-start-1 lg:row-start-1"
        style={categoryStyle(course.category.color)}
      >
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted">
          <Link to="/courses" className="hover:text-ink hover:underline">
            Courses
          </Link>
          <ChevronRight className="size-3.5" aria-hidden />
          <Link
            to={`/categories/${course.category.slug}`}
            className="hover:text-ink hover:underline"
          >
            {course.category.name}
          </Link>
        </nav>
        <CategoryTag name={course.category.name} color={course.category.color} className="mt-6" />
        <h1 className="mt-4 text-[34px] leading-tight font-bold tracking-[-0.02em] text-balance text-ink sm:text-[44px]">
          {course.title}
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted text-pretty">
          {course.subtitle}
        </p>
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          {course.ratingCount > 0 && course.ratingAvg !== null && (
            <li>
              <a href="#reviews" className="inline-flex items-center gap-2 hover:text-ink">
                <span className="font-bold text-ink tabular-nums">
                  {course.ratingAvg.toFixed(1)}
                </span>
                <Stars value={course.ratingAvg} />
                <span className="underline-offset-2 hover:underline">
                  {course.ratingCount} {course.ratingCount === 1 ? 'review' : 'reviews'}
                </span>
              </a>
            </li>
          )}
          <li className="inline-flex items-center gap-2">
            <BarChart3 className="size-4" aria-hidden /> {levelLabel[course.level]}
          </li>
          <li className="inline-flex items-center gap-2">
            <Clock className="size-4" aria-hidden /> {formatDuration(course.totalDurationSec)}
          </li>
          <li className="inline-flex items-center gap-2">
            <BookOpen className="size-4" aria-hidden /> {plural(course.lessonCount, 'lesson')}
          </li>
          <li className="inline-flex items-center gap-2">
            <Globe className="size-4" aria-hidden /> {languageName(course.language)}
          </li>
          <li>Updated {monthYear.format(new Date(course.updatedAt))}</li>
        </ul>
        <p className="mt-6 text-sm text-muted">
          Created by{' '}
          <Link
            to={`/instructors/${course.instructor.id}`}
            className="font-semibold text-ink hover:underline"
          >
            {course.instructor.name}
          </Link>
        </p>
      </header>

      <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1" aria-label="Enrollment">
        <div className="lg:sticky lg:top-24">
          <EnrollCard course={course} />
        </div>
      </aside>

      <div className="min-w-0 space-y-12 lg:col-start-1 lg:row-start-2">
        {course.outcomes.length > 0 && (
          <Section title="What you’ll learn">
            <ul className="grid gap-x-8 gap-y-3 rounded-card bg-surface p-6 shadow-card sm:grid-cols-2 sm:p-8">
              {course.outcomes.map((outcome) => (
                <li key={outcome} className="flex gap-3 text-[15px] leading-relaxed text-ink">
                  <Check
                    className="mt-1 size-4 shrink-0 text-success"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                  {outcome}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="Course content">
          <Curriculum course={course} />
        </Section>

        {course.requirements.length > 0 && (
          <Section title="Requirements">
            <ul className="list-disc space-y-2 pl-5 text-[15px] text-ink marker:text-muted">
              {course.requirements.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="About this course">
          <Markdown>{course.description}</Markdown>
        </Section>

        {course.audience.length > 0 && (
          <Section title="Who this course is for">
            <ul className="list-disc space-y-2 pl-5 text-[15px] text-ink marker:text-muted">
              {course.audience.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="Your instructor">
          <Link
            to={`/instructors/${course.instructor.id}`}
            className="flex gap-5 rounded-card bg-surface p-6 shadow-card transition-shadow hover:shadow-float"
          >
            <Avatar
              name={course.instructor.name}
              imageUrl={course.instructor.avatarUrl}
              size="lg"
            />
            <div>
              <p className="text-lg font-bold text-ink">{course.instructor.name}</p>
              <p className="text-sm text-muted">{course.instructor.headline}</p>
              {course.instructor.bio && (
                <p className="mt-3 text-[15px] leading-relaxed text-ink/85">
                  {course.instructor.bio}
                </p>
              )}
            </div>
          </Link>
        </Section>

        <ReviewsSection course={course} />
      </div>
    </article>
  );
}
