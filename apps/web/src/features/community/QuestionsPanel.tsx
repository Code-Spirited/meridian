import { BadgeCheck, ChevronDown, MessagesSquare, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import {
  QA_BODY_MAX,
  QUESTION_TITLE_MAX,
  type QaAuthor,
  type QuestionSummary,
} from '@meridian/shared';
import { Avatar } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { Spinner } from '../../components/ui/loader';
import { ApiRequestError } from '../../lib/api';
import { cn } from '../../lib/cn';
import { useAskQuestion, useQuestion, useQuestionMutations, useQuestions } from './community.api';
import { timeAgo } from './time-ago';

const errorMessage = (e: unknown) =>
  e instanceof ApiRequestError ? e.message : 'Something went wrong. Try again.';
const fieldClass =
  'w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-[15px] text-ink placeholder:text-muted/80 focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none';

function AuthorLine({ author, createdAt }: { author: QaAuthor; createdAt: string }) {
  const name = author.name ?? 'Former learner';
  return (
    <div className="flex items-center gap-2.5">
      <Avatar name={name} imageUrl={author.avatarUrl} size="sm" />
      <p className="text-sm text-muted">
        <span className="font-semibold text-ink">{name}</span>
        {author.isInstructor && (
          <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-text">
            <BadgeCheck className="size-3.5" aria-hidden /> Instructor
          </span>
        )}
        <span className="ml-2">{timeAgo(createdAt)}</span>
      </p>
    </div>
  );
}

function AskForm({
  slug,
  lessonId,
  onAsked,
}: {
  slug: string;
  lessonId: string;
  onAsked: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const ask = useAskQuestion(slug, lessonId);
  if (!open) {
    return (
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Ask a question
      </Button>
    );
  }
  return (
    <form
      className="space-y-3 rounded-xl border border-line p-4"
      onSubmit={(e) => {
        e.preventDefault();
        ask.mutate(
          { title, body },
          {
            onSuccess: (question) => {
              toast.success('Question posted. You’ll be notified when someone answers.');
              setTitle('');
              setBody('');
              setOpen(false);
              onAsked(question.id);
            },
            onError: (err) => toast.error(errorMessage(err)),
          },
        );
      }}
    >
      <div>
        <label htmlFor={`q-title-${lessonId}`} className="text-sm font-semibold text-ink">
          Your question
        </label>
        <input
          id={`q-title-${lessonId}`}
          value={title}
          maxLength={QUESTION_TITLE_MAX}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Why does the browser cache DNS answers?"
          className={cn(fieldClass, 'mt-2 h-11 py-0')}
          autoFocus
        />
      </div>
      <div>
        <label htmlFor={`q-body-${lessonId}`} className="text-sm font-semibold text-ink">
          Details <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id={`q-body-${lessonId}`}
          value={body}
          maxLength={QA_BODY_MAX}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What have you tried? Which part is unclear?"
          className={cn(fieldClass, 'mt-2 min-h-24')}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={title.trim().length < 5 || ask.isPending}>
          {ask.isPending && <Spinner />}
          Post question
        </Button>
      </div>
    </form>
  );
}

function Thread({
  slug,
  lessonId,
  summary,
  onDeleted,
}: {
  slug: string;
  lessonId: string;
  summary: QuestionSummary;
  onDeleted: () => void;
}) {
  const { data: question, isPending } = useQuestion(summary.id);
  const { answer, removeAnswer, removeQuestion } = useQuestionMutations(slug, lessonId, summary.id);
  const [draft, setDraft] = useState('');

  return (
    <div className="mt-4 space-y-4 border-t border-line pt-4">
      {summary.body && (
        <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-ink">{summary.body}</p>
      )}
      {summary.canDelete && (
        <button
          type="button"
          onClick={() =>
            removeQuestion.mutate(undefined, {
              onSuccess: () => {
                toast.success('Question deleted');
                onDeleted();
              },
              onError: (err) => toast.error(errorMessage(err)),
            })
          }
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-danger"
        >
          <Trash2 className="size-3.5" aria-hidden /> Delete question
        </button>
      )}

      {isPending ? (
        <div className="h-16 animate-pulse rounded-xl bg-surface-2" aria-hidden />
      ) : question && question.answers.length > 0 ? (
        <ul className="space-y-3">
          {question.answers.map((a) => (
            <li
              key={a.id}
              className={cn(
                'rounded-xl p-4',
                a.author.isInstructor
                  ? 'border-l-4 border-accent bg-accent-soft/40'
                  : 'bg-surface-2',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <AuthorLine author={a.author} createdAt={a.createdAt} />
                {a.canDelete && (
                  <button
                    type="button"
                    aria-label="Delete answer"
                    onClick={() =>
                      removeAnswer.mutate(a.id, {
                        onError: (err) => toast.error(errorMessage(err)),
                      })
                    }
                    className="grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                )}
              </div>
              <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-wrap text-ink">
                {a.body}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">No answers yet. Know the answer? Help out below.</p>
      )}

      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          answer.mutate(draft, {
            onSuccess: () => setDraft(''),
            onError: (err) => toast.error(errorMessage(err)),
          });
        }}
      >
        <label htmlFor={`answer-${summary.id}`} className="sr-only">
          Your answer
        </label>
        <textarea
          id={`answer-${summary.id}`}
          value={draft}
          maxLength={QA_BODY_MAX}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write an answer…"
          className={cn(fieldClass, 'min-h-20')}
        />
        <div className="flex justify-end">
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            disabled={!draft.trim() || answer.isPending}
          >
            {answer.isPending && <Spinner />}
            Post answer
          </Button>
        </div>
      </form>
    </div>
  );
}

/** Questions & answers under a lesson, shared by everyone taking the course. */
export function QuestionsPanel({ slug, lessonId }: { slug: string; lessonId: string }) {
  const { data: questions, isPending } = useQuestions(slug, lessonId);
  const [params, setParams] = useSearchParams();
  const openId = params.get('question');
  const openRef = useRef<HTMLLIElement>(null);

  const setOpen = (id: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (id) next.set('question', id);
        else next.delete('question');
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  // Arriving from a notification: bring the question into view once the list has loaded.
  const [scrolledTo, setScrolledTo] = useState<string | null>(null);
  useEffect(() => {
    if (openId && questions && openId !== scrolledTo && openRef.current) {
      openRef.current.scrollIntoView({ block: 'start' });
      setScrolledTo(openId);
    }
  }, [openId, questions, scrolledTo]);

  return (
    <section aria-labelledby="qa-title" className="rounded-card bg-surface p-6 shadow-card sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2
            id="qa-title"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink"
          >
            <MessagesSquare className="size-5 text-muted" aria-hidden /> Questions & answers
          </h2>
          <p className="mt-1 text-sm text-muted">
            Visible to everyone in this course. The instructor is notified of new questions.
          </p>
        </div>
      </div>

      <div className="mt-5">
        <AskForm slug={slug} lessonId={lessonId} onAsked={(id) => setOpen(id)} />
      </div>

      {isPending ? (
        <div className="mt-5 h-20 animate-pulse rounded-xl bg-surface-2" aria-hidden />
      ) : questions && questions.length > 0 ? (
        <ul className="mt-5 space-y-3">
          {questions.map((q) => {
            const open = q.id === openId;
            return (
              <li
                key={q.id}
                ref={open ? openRef : undefined}
                className="scroll-mt-24 rounded-xl border border-line p-4"
              >
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpen(open ? null : q.id)}
                  className="flex w-full items-start justify-between gap-3 text-left"
                >
                  <div className="min-w-0 space-y-2">
                    <p className="font-semibold text-ink">{q.title}</p>
                    <AuthorLine author={q.author} createdAt={q.createdAt} />
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {q.hasInstructorAnswer && (
                      <span className="hidden rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success sm:inline">
                        Instructor answered
                      </span>
                    )}
                    <span className="text-sm text-muted tabular-nums">
                      {q.answerCount} {q.answerCount === 1 ? 'answer' : 'answers'}
                    </span>
                    <ChevronDown
                      className={cn('size-4 text-muted transition-transform', open && 'rotate-180')}
                      aria-hidden
                    />
                  </div>
                </button>
                {open && (
                  <Thread
                    slug={slug}
                    lessonId={lessonId}
                    summary={q}
                    onDeleted={() => setOpen(null)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-muted">
          No questions about this lesson yet. If something is unclear, ask: others probably wonder
          too.
        </p>
      )}
    </section>
  );
}
