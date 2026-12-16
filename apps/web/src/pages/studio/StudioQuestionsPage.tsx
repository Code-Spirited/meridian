import { Link } from 'react-router';
import { useState } from 'react';
import { useStudioQuestions } from '../../features/community/community.api';
import { timeAgo } from '../../features/community/time-ago';
import { cn } from '../../lib/cn';
import { usePageTitle } from '../../lib/usePageTitle';

const FILTERS = [
  { value: 'unanswered', label: 'Needs your answer' },
  { value: 'all', label: 'All questions' },
] as const;

/** Every learner question across the instructor's courses; unanswered ones first. */
export function StudioQuestionsPage() {
  usePageTitle('Learner questions');
  const [filter, setFilter] = useState<'unanswered' | 'all'>('unanswered');
  const { data: questions, isPending } = useStudioQuestions(filter);
  return (
    <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-12">
      <Link to="/studio" className="text-sm text-muted hover:text-ink hover:underline">
        ← Studio
      </Link>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink">Learner questions</h1>
      <p className="mt-2 text-muted">
        Questions asked under your lessons. Answering opens the lesson, so you see what the learner
        saw.
      </p>

      <div
        role="radiogroup"
        aria-label="Show"
        className="mt-6 inline-flex rounded-full bg-surface p-1 shadow-card"
      >
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="radio"
            aria-checked={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              'h-9 rounded-full px-4 text-sm font-semibold transition-colors',
              filter === f.value ? 'bg-ink text-bg' : 'text-muted hover:text-ink',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isPending ? (
        <div className="mt-6 h-32 animate-pulse rounded-card bg-surface" aria-hidden />
      ) : !questions || questions.length === 0 ? (
        <div className="mt-6 rounded-card border border-dashed border-line px-6 py-14 text-center">
          <p className="font-bold text-ink">
            {filter === 'unanswered' ? 'All questions answered' : 'No questions yet'}
          </p>
          <p className="mt-1 text-muted">
            {filter === 'unanswered'
              ? 'Nice work. New questions will appear here and in your notifications.'
              : 'When learners ask about a lesson, their questions appear here.'}
          </p>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-card bg-surface shadow-card">
          {questions.map((q) => (
            <li key={q.id}>
              <Link
                to={`/learn/${q.course.slug}/${q.lesson.id}?question=${q.id}`}
                className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-surface-2 sm:px-6"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{q.title}</p>
                  <p className="mt-0.5 truncate text-sm text-muted">
                    {q.course.title} · {q.lesson.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {q.authorName ?? 'Former learner'} · {timeAgo(q.createdAt)}
                  </p>
                </div>
                <span className="text-sm text-muted tabular-nums">
                  {q.answerCount} {q.answerCount === 1 ? 'answer' : 'answers'}
                </span>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-1 text-xs font-semibold',
                    q.hasInstructorAnswer
                      ? 'bg-success-soft text-success'
                      : 'bg-warning-soft text-warning',
                  )}
                >
                  {q.hasInstructorAnswer ? 'Answered' : 'Needs answer'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
