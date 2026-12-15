import { ArrowLeft, Eye } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useBlocker, useParams } from 'react-router';
import { toast } from 'sonner';
import {
  readingTimeSec,
  updateLessonSchema,
  formatDuration,
  type StudioLesson,
  type UpdateLessonInput,
} from '@meridian/shared';
import { TextAreaField, TextField } from '../../components/form/fields';
import { Button, buttonStyles } from '../../components/ui/button';
import { Dialog } from '../../components/ui/dialog';
import { FullPageLoader, Spinner } from '../../components/ui/loader';
import { Markdown } from '../../components/ui/markdown';
import { QuizBuilder, type QuizDraft } from '../../features/studio/QuizBuilder';
import {
  useLessonMutations,
  useStudioCourse,
  useStudioLesson,
} from '../../features/studio/studio.api';
import { VideoEditor } from '../../features/studio/VideoEditor';
import { ApiRequestError } from '../../lib/api';
import { cn } from '../../lib/cn';
import { usePageTitle } from '../../lib/usePageTitle';
import { NotFoundPage } from '../NotFoundPage';

interface Draft {
  title: string;
  isPreview: boolean;
  articleBody: string;
  transcript: string;
  quiz: QuizDraft;
}

const toDraft = (lesson: StudioLesson): Draft => ({
  title: lesson.title,
  isPreview: lesson.isPreview,
  articleBody: lesson.articleBody,
  transcript: lesson.transcript,
  quiz: lesson.quiz,
});

const typeLabel = { article: 'Article', quiz: 'Quiz', video: 'Video' } as const;

function Editor({
  lesson,
  courseId,
  courseSlug,
}: {
  lesson: StudioLesson;
  courseId: string;
  courseSlug: string;
}) {
  const { save } = useLessonMutations(courseId, lesson.id);
  const [draft, setDraft] = useState<Draft>(() => toDraft(lesson));
  const [saved, setSaved] = useState<Draft>(() => toDraft(lesson));
  const [quizErrors, setQuizErrors] = useState<Record<number, string>>({});
  const [preview, setPreview] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  // Protect unsaved work: ask before leaving the page or closing the tab.
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input: UpdateLessonInput = { title: draft.title, isPreview: draft.isPreview };
    if (lesson.type === 'article') input.articleBody = draft.articleBody;
    if (lesson.type === 'video') input.transcript = draft.transcript;
    if (lesson.type === 'quiz') input.quiz = draft.quiz;

    const parsed = updateLessonSchema.safeParse(input);
    if (!parsed.success) {
      // Point each problem at its question ("questions.2.options" → question 3).
      const byQuestion: Record<number, string> = {};
      for (const issue of parsed.error.issues) {
        if (
          issue.path[0] === 'quiz' &&
          issue.path[1] === 'questions' &&
          typeof issue.path[2] === 'number'
        ) {
          byQuestion[issue.path[2]] ??= issue.message;
        }
      }
      setQuizErrors(byQuestion);
      toast.error(parsed.error.issues[0]?.message ?? 'Some fields need attention.');
      return;
    }
    setQuizErrors({});
    save.mutate(parsed.data, {
      onSuccess: (updated) => {
        const next = toDraft(updated);
        setDraft(next);
        setSaved(next);
        toast.success('Lesson saved');
      },
      onError: (err) =>
        toast.error(err instanceof ApiRequestError ? err.message : 'Couldn’t save.'),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <section className="space-y-5 rounded-card bg-surface p-6 shadow-card sm:p-8">
        <TextField
          label="Lesson title"
          value={draft.title}
          maxLength={120}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
        />
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={draft.isPreview}
            onChange={(e) => setDraft({ ...draft, isPreview: e.target.checked })}
            className="mt-1 size-4 accent-[var(--accent-text)]"
          />
          <span>
            <span className="block text-sm font-semibold text-ink">Free preview</span>
            <span className="block text-[13px] text-muted">
              Anyone can open this lesson before enrolling. Your first lesson is a good choice.
            </span>
          </span>
        </label>
      </section>

      <section className="rounded-card bg-surface p-6 shadow-card sm:p-8">
        <h2 className="mb-5 text-lg font-bold tracking-tight text-ink">{typeLabel[lesson.type]}</h2>

        {lesson.type === 'article' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className="flex gap-1 rounded-full bg-surface-2 p-1 text-sm font-semibold"
                role="group"
                aria-label="Article view"
              >
                {[false, true].map((p) => (
                  <button
                    key={String(p)}
                    type="button"
                    aria-pressed={preview === p}
                    onClick={() => setPreview(p)}
                    className={cn(
                      'rounded-full px-4 py-1.5',
                      preview === p ? 'bg-surface text-ink shadow-card' : 'text-muted',
                    )}
                  >
                    {p ? 'Preview' : 'Write'}
                  </button>
                ))}
              </div>
              <p className="text-[13px] text-muted">
                {draft.articleBody.trim().split(/\s+/).filter(Boolean).length} words · about{' '}
                {formatDuration(readingTimeSec(draft.articleBody))} to read
              </p>
            </div>
            {preview ? (
              <div className="min-h-80 rounded-xl border border-line px-5 py-5">
                {draft.articleBody.trim() ? (
                  <Markdown>{draft.articleBody}</Markdown>
                ) : (
                  <p className="text-muted">Nothing to preview yet.</p>
                )}
              </div>
            ) : (
              <TextAreaField
                label="Article text (Markdown)"
                hint="## Heading · **bold** · - list item · | tables | too"
                value={draft.articleBody}
                onChange={(e) => setDraft({ ...draft, articleBody: e.target.value })}
                className="min-h-96 font-mono text-sm leading-relaxed"
              />
            )}
          </div>
        )}

        {lesson.type === 'quiz' && (
          <QuizBuilder
            value={draft.quiz}
            onChange={(quiz) => setDraft({ ...draft, quiz })}
            errors={quizErrors}
          />
        )}

        {lesson.type === 'video' && (
          <div className="space-y-8">
            <VideoEditor lesson={lesson} courseId={courseId} courseSlug={courseSlug} />
            <TextAreaField
              label="Transcript (optional)"
              hint="The words spoken in the video. Shown under the video, and helpful for anyone who prefers reading."
              value={draft.transcript}
              onChange={(e) => setDraft({ ...draft, transcript: e.target.value })}
              className="min-h-40"
            />
          </div>
        )}
      </section>

      <div className="sticky bottom-20 z-10 flex justify-end md:bottom-6">
        <Button
          type="submit"
          size="lg"
          disabled={!dirty || save.isPending}
          className="shadow-float"
        >
          {save.isPending && <Spinner />}
          {dirty ? 'Save lesson' : 'All changes saved'}
        </Button>
      </div>

      <Dialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title="Leave without saving?"
        description="Your changes to this lesson haven’t been saved."
      >
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => blocker.reset?.()}>
            Stay
          </Button>
          <Button variant="danger" onClick={() => blocker.proceed?.()}>
            Leave and discard
          </Button>
        </div>
      </Dialog>
    </form>
  );
}

export function LessonEditorPage() {
  const { courseId = '', lessonId = '' } = useParams();
  const { data: course } = useStudioCourse(courseId);
  const { data: lesson, isPending } = useStudioLesson(lessonId);
  usePageTitle(lesson ? `${lesson.title} · Studio` : 'Studio');

  if (isPending) return <FullPageLoader />;
  if (!lesson || lesson.courseId !== courseId) return <NotFoundPage />;

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/studio/courses/${courseId}/curriculum`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden /> {course?.title ?? 'Course'}
        </Link>
        {course && (
          <Link
            to={`/learn/${course.slug}/${lesson.id}`}
            target="_blank"
            rel="noopener"
            className={buttonStyles('ghost', 'sm')}
          >
            <Eye className="size-4" aria-hidden /> Preview lesson
          </Link>
        )}
      </div>
      <h1 className="mt-4 mb-8 text-3xl font-bold tracking-tight text-ink">Edit lesson</h1>
      {course && (
        <Editor key={lesson.id} lesson={lesson} courseId={courseId} courseSlug={course.slug} />
      )}
    </div>
  );
}
