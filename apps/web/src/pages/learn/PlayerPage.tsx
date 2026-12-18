import * as RadixDialog from '@radix-ui/react-dialog';
import { ArrowLeft, ArrowRight, CheckCircle2, ListTree, Lock, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { formatDuration, type PlayerOutlineResponse } from '@meridian/shared';
import { Button, buttonStyles } from '../../components/ui/button';
import { FullPageLoader, Spinner } from '../../components/ui/loader';
import { Markdown } from '../../components/ui/markdown';
import { useMe } from '../../features/auth/auth.api';
import {
  useCompleteLesson,
  useEnroll,
  useLesson,
  useMarkVisited,
  usePlayerOutline,
} from '../../features/learning/learning.api';
import { flattenLessons } from '../../features/learning/next-lesson';
import { CourseCompleteDialog } from '../../features/learning/player/CourseCompleteDialog';
import { CurriculumNav } from '../../features/learning/player/CurriculumNav';
import { NotesPanel } from '../../features/learning/player/NotesPanel';
import { QuestionsPanel } from '../../features/community/QuestionsPanel';
import { TutorPanel } from '../../features/tutor/TutorPanel';
import { QuizLesson } from '../../features/learning/player/QuizLesson';
import { VideoLesson } from '../../features/learning/player/VideoLesson';
import { ThemeToggle } from '../../features/theme/ThemeToggle';
import { ApiRequestError } from '../../lib/api';
import { cn } from '../../lib/cn';
import { usePageTitle } from '../../lib/usePageTitle';
import { NotFoundPage } from '../NotFoundPage';

/**
 * The course player (ARCHITECTURE.md §6): a focused, full-screen layout with the lesson in the
 * middle, the curriculum beside it, and only the controls needed to learn.
 */

function EnrollPrompt({
  slug,
  title,
  reason,
}: {
  slug: string;
  title: string;
  reason: 'locked' | 'preview';
}) {
  const { data: user } = useMe();
  const enroll = useEnroll(slug);
  const navigate = useNavigate();
  const action = user ? (
    <Button
      onClick={() =>
        enroll.mutate(undefined, {
          onSuccess: () => toast.success(`You’re enrolled in ${title}`),
          onError: (e) =>
            toast.error(e instanceof ApiRequestError ? e.message : 'Couldn’t enroll. Try again.'),
        })
      }
      disabled={enroll.isPending}
    >
      {enroll.isPending && <Spinner />}
      Enroll for free
    </Button>
  ) : (
    <Button onClick={() => navigate(`/signup?next=${encodeURIComponent(`/courses/${slug}`)}`)}>
      Create a free account
    </Button>
  );

  if (reason === 'preview') {
    return (
      <div className="flex flex-col gap-4 rounded-card border border-accent/40 bg-accent-soft/60 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[15px] text-ink">
          <span className="font-semibold">You’re viewing a free preview.</span> Enroll to unlock
          every lesson and save your progress.
        </p>
        <div className="shrink-0">{action}</div>
      </div>
    );
  }
  return (
    <div className="rounded-card bg-surface px-6 py-14 text-center shadow-card">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-surface-2 text-muted">
        <Lock className="size-6" aria-hidden />
      </span>
      <h2 className="mt-5 text-xl font-bold text-ink">This lesson is part of the course</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">
        {title} is free. Enroll to open every lesson, take the quizzes and keep track of your
        progress.
      </p>
      <div className="mt-6">{action}</div>
    </div>
  );
}

function PlayerBody({
  slug,
  lessonId,
  outline,
}: {
  slug: string;
  lessonId: string;
  outline: PlayerOutlineResponse;
}) {
  const navigate = useNavigate();
  const { data: user } = useMe();
  const lessonQuery = useLesson(slug, lessonId);
  const complete = useCompleteLesson(slug);
  const visit = useMarkVisited(slug);
  const [finishedOpen, setFinishedOpen] = useState(false);
  const [certificateCode, setCertificateCode] = useState<string | null>(null);
  const [contentsOpen, setContentsOpen] = useState(false);
  const visited = useRef<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const { course, enrollment } = outline;
  const lessons = flattenLessons(course.sections);
  const index = lessons.findIndex((l) => l.id === lessonId);
  const current = lessons[index];
  const previous = index > 0 ? lessons[index - 1] : undefined;
  const next = index >= 0 ? lessons[index + 1] : undefined;
  const data = lessonQuery.data;
  usePageTitle(current ? `${current.title} · ${course.title}` : course.title);

  // Remember this lesson for "Continue where you left off" (enrolled learners only).
  useEffect(() => {
    if (data?.access === 'enrolled' && visited.current !== lessonId) {
      visited.current = lessonId;
      visit.mutate(lessonId);
    }
  }, [data?.access, lessonId, visit]);

  // On a new lesson: move focus to its title, so keyboard and screen-reader users start there.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [lessonId]);

  if (index === -1 || !current) return <NotFoundPage />;
  const locked =
    lessonQuery.error instanceof ApiRequestError && lessonQuery.error.code === 'NOT_ENROLLED';

  function goNext() {
    if (next) navigate(`/learn/${slug}/${next.id}`);
  }

  /** The course is done: celebrate, with a link to the certificate just issued. */
  function celebrate(r: { courseJustCompleted: boolean; certificateCode: string | null }) {
    if (!r.courseJustCompleted) return false;
    setCertificateCode(r.certificateCode);
    setFinishedOpen(true);
    return true;
  }

  function onCompleted(r: { courseJustCompleted: boolean; certificateCode: string | null }) {
    if (!celebrate(r) && next) goNext();
  }

  const curriculum = (onNavigate?: () => void) => (
    <CurriculumNav
      slug={slug}
      sections={course.sections}
      enrollment={enrollment}
      currentLessonId={lessonId}
      onNavigate={onNavigate}
      isStaff={outline.isStaff}
    />
  );

  return (
    <div className="min-h-dvh">
      <a
        href="#lesson"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-bg"
      >
        Skip to lesson
      </a>
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/90 backdrop-blur-md">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <Link
            to={`/courses/${slug}`}
            className="inline-flex min-w-0 items-center gap-2 rounded-full py-2 pr-3 pl-2 text-sm font-semibold text-ink hover:bg-surface-2"
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{course.title}</span>
          </Link>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            {enrollment && (
              <div className="hidden items-center gap-3 sm:flex">
                <div
                  className="h-2 w-32 rounded-full bg-surface-2"
                  role="progressbar"
                  aria-label="Course progress"
                  aria-valuenow={enrollment.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-ember transition-[width] duration-500"
                    style={{ width: `${enrollment.percent}%` }}
                  />
                </div>
                <span className="text-sm font-semibold text-ink tabular-nums">
                  {enrollment.percent}%
                </span>
              </div>
            )}
            <Button
              variant="secondary"
              size="sm"
              className="lg:hidden"
              onClick={() => setContentsOpen(true)}
            >
              <ListTree className="size-4" aria-hidden /> Contents
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1400px] lg:grid-cols-[1fr_360px]">
        <main id="lesson" className="min-w-0 px-5 py-10 sm:px-10 lg:py-12">
          <div className="mx-auto max-w-3xl space-y-8">
            <div>
              <p className="text-sm font-medium text-muted">
                {current.sectionTitle} · Lesson {index + 1} of {lessons.length} ·{' '}
                {formatDuration(current.durationSec)}
              </p>
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="mt-2 text-[30px] leading-tight font-bold tracking-tight text-balance text-ink focus:outline-none sm:text-4xl"
              >
                {current.title}
              </h1>
            </div>

            {data?.access === 'preview' && (
              <EnrollPrompt slug={slug} title={course.title} reason="preview" />
            )}
            {outline.isStaff && !enrollment && (
              <p
                className="rounded-card border border-line bg-surface-2 px-5 py-4 text-[15px] text-ink"
                role="note"
              >
                <span className="font-semibold">
                  Instructor preview{outline.status !== 'published' ? ' (not published yet)' : ''}.
                </span>{' '}
                You can open every lesson. Nothing you do here is saved as progress.
              </p>
            )}

            {locked ? (
              <EnrollPrompt slug={slug} title={course.title} reason="locked" />
            ) : lessonQuery.isPending ? (
              <div className="space-y-4" aria-hidden>
                {[90, 100, 75, 95, 60].map((w, i) => (
                  <div
                    key={i}
                    className="h-4 animate-pulse rounded bg-surface-2"
                    style={{ width: `${w}%` }}
                  />
                ))}
              </div>
            ) : lessonQuery.isError || !data ? (
              <div className="rounded-card bg-surface p-6 text-center shadow-card">
                <p className="font-semibold text-ink">This lesson couldn’t be loaded.</p>
                <Button variant="secondary" className="mt-4" onClick={() => lessonQuery.refetch()}>
                  Try again
                </Button>
              </div>
            ) : data.lesson.type === 'article' && data.lesson.article ? (
              <>
                <Markdown>{data.lesson.article.body}</Markdown>
                {data.access === 'enrolled' && (
                  <div className="flex flex-col gap-4 rounded-card bg-surface p-6 shadow-card sm:flex-row sm:items-center sm:justify-between">
                    {data.completed ? (
                      <p className="inline-flex items-center gap-2 font-semibold text-success">
                        <CheckCircle2 className="size-5" aria-hidden /> Lesson completed
                      </p>
                    ) : (
                      <p className="text-[15px] text-ink">
                        Finished reading? Mark it complete to save your progress.
                      </p>
                    )}
                    {!data.completed ? (
                      <Button
                        onClick={() =>
                          complete.mutate(lessonId, {
                            onSuccess: (r) => onCompleted(r),
                            onError: (e) =>
                              toast.error(
                                e instanceof ApiRequestError
                                  ? e.message
                                  : 'Couldn’t save. Try again.',
                              ),
                          })
                        }
                        disabled={complete.isPending}
                      >
                        {complete.isPending && <Spinner />}
                        {next ? 'Complete and continue' : 'Complete lesson'}
                      </Button>
                    ) : (
                      next && (
                        <Link to={`/learn/${slug}/${next.id}`} className={buttonStyles('primary')}>
                          Next lesson <ArrowRight className="size-4" aria-hidden />
                        </Link>
                      )
                    )}
                  </div>
                )}
              </>
            ) : data.lesson.type === 'quiz' && data.lesson.quiz ? (
              <QuizLesson
                key={`quiz-${lessonId}`}
                slug={slug}
                lesson={data.lesson}
                bestScore={data.bestScore}
                isPreview={data.access === 'preview'}
                onResult={(r) => celebrate(r)}
              />
            ) : data.lesson.type === 'video' ? (
              <VideoLesson
                key={`video-${lessonId}`}
                slug={slug}
                data={data}
                onWatched={() =>
                  complete.mutate(lessonId, {
                    onSuccess: (r) => {
                      toast.success('Lesson complete');
                      celebrate(r);
                    },
                  })
                }
              />
            ) : (
              <p className="text-muted">This type of lesson isn’t available yet.</p>
            )}

            {/* Previous / next */}
            <nav aria-label="Lessons" className="grid grid-cols-2 gap-4 border-t border-line pt-6">
              {/* Two equal halves: long titles shorten with "…" instead of colliding. */}
              {previous ? (
                <Link
                  to={`/learn/${slug}/${previous.id}`}
                  className={cn(buttonStyles('ghost'), 'min-w-0 justify-start')}
                >
                  <ArrowLeft className="size-4 shrink-0" aria-hidden />
                  <span className="truncate">
                    <span className="sr-only">Previous: </span>
                    {previous.title}
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link
                  to={`/learn/${slug}/${next.id}`}
                  className={cn(buttonStyles('ghost'), 'min-w-0 justify-end')}
                >
                  <span className="truncate">
                    <span className="sr-only">Next: </span>
                    {next.title}
                  </span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden />
                </Link>
              )}
            </nav>

            {data && user && (
              <TutorPanel
                key={`tutor-${lessonId}`}
                slug={slug}
                lessonId={lessonId}
                lessonType={data.lesson.type}
              />
            )}
            {data && !user && (
              <p className="rounded-card bg-surface px-6 py-5 text-sm text-muted shadow-card">
                Stuck on something?{' '}
                <Link
                  to={`/login?next=${encodeURIComponent(`/learn/${slug}/${lessonId}`)}`}
                  className="font-semibold text-ink underline underline-offset-2"
                >
                  Sign in
                </Link>{' '}
                to ask the AI tutor about this lesson.
              </p>
            )}
            {data?.access === 'enrolled' && <NotesPanel slug={slug} lessonId={lessonId} />}
            {(data?.access === 'enrolled' || data?.access === 'staff') && (
              <QuestionsPanel slug={slug} lessonId={lessonId} />
            )}
          </div>
        </main>

        {/* Curriculum: beside the lesson on large screens… */}
        <aside className="hidden border-l border-line/70 lg:block" aria-label="Course outline">
          <div className="sticky top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto px-4 py-8">
            {curriculum()}
          </div>
        </aside>
      </div>

      {/* …and in a panel that slides in on smaller screens. */}
      <RadixDialog.Root open={contentsOpen} onOpenChange={setContentsOpen}>
        <RadixDialog.Portal>
          <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-[fade-in_150ms_ease-out]" />
          <RadixDialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[min(400px,92vw)] flex-col bg-surface shadow-float focus:outline-none data-[state=open]:animate-[slide-in_200ms_ease-out]">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <RadixDialog.Title className="font-bold text-ink">Course content</RadixDialog.Title>
              <RadixDialog.Close
                aria-label="Close"
                className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-2"
              >
                <X className="size-4" aria-hidden />
              </RadixDialog.Close>
            </div>
            <RadixDialog.Description className="sr-only">
              All sections and lessons of this course
            </RadixDialog.Description>
            <div className="flex-1 overflow-y-auto px-3 py-5">
              {curriculum(() => setContentsOpen(false))}
            </div>
          </RadixDialog.Content>
        </RadixDialog.Portal>
      </RadixDialog.Root>

      <CourseCompleteDialog
        open={finishedOpen}
        onOpenChange={setFinishedOpen}
        courseTitle={course.title}
        certificateCode={certificateCode}
      />
    </div>
  );
}

export function PlayerPage() {
  const { slug = '', lessonId = '' } = useParams();
  const { isPending: mePending } = useMe();
  const outline = usePlayerOutline(slug, !mePending);

  if (mePending || outline.isPending) return <FullPageLoader />;
  if (outline.isError || !outline.data) return <NotFoundPage />;
  return <PlayerBody key={slug} slug={slug} lessonId={lessonId} outline={outline.data} />;
}
