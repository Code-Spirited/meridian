import { Check, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PlayerLesson, QuizResult } from '@meridian/shared';
import { FormAlert } from '../../../components/form/fields';
import { Button } from '../../../components/ui/button';
import { Spinner } from '../../../components/ui/loader';
import { ApiRequestError } from '../../../lib/api';
import { cn } from '../../../lib/cn';
import { useSubmitQuiz } from '../learning.api';

/**
 * A quiz. Answers are checked on the SERVER (the browser never has them). After checking,
 * every question shows whether you were right, the right answer, and why.
 */
export function QuizLesson({
  slug,
  lesson,
  bestScore,
  isPreview,
  onResult,
}: {
  slug: string;
  lesson: PlayerLesson;
  bestScore: number | null;
  isPreview: boolean;
  onResult: (result: QuizResult) => void;
}) {
  const quiz = lesson.quiz!;
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const submit = useSubmitQuiz(slug, lesson.id);
  const summaryRef = useRef<HTMLDivElement>(null);

  // (A new lesson starts with a clean quiz: the player gives each quiz its own `key`,
  // so React creates a fresh component instead of reusing this one.)

  // After checking, move keyboard and screen-reader focus to the score.
  useEffect(() => {
    if (result) summaryRef.current?.focus();
  }, [result]);

  const allAnswered = quiz.questions.every((q) => (answers[q.id]?.length ?? 0) > 0);
  const resultFor = (questionId: string) =>
    result?.results.find((r) => r.questionId === questionId);

  function choose(questionId: string, optionId: string, multiple: boolean) {
    if (result) return;
    setAnswers((current) => {
      const chosen = current[questionId] ?? [];
      if (!multiple) return { ...current, [questionId]: [optionId] };
      return {
        ...current,
        [questionId]: chosen.includes(optionId)
          ? chosen.filter((id) => id !== optionId)
          : [...chosen, optionId],
      };
    });
  }

  async function check() {
    const outcome = await submit.mutateAsync({
      answers: quiz.questions.map((q) => ({ questionId: q.id, optionIds: answers[q.id] ?? [] })),
    });
    setResult(outcome);
    onResult(outcome);
  }

  function retry() {
    setAnswers({});
    setResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="space-y-8">
      <p className="text-[15px] text-muted">
        {quiz.questions.length} questions · pass mark {quiz.passPercent}%
        {bestScore !== null && ` · your best so far: ${bestScore}%`}
      </p>

      {result && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="status"
          className={cn(
            'rounded-card p-6 focus:outline-none',
            result.passed ? 'bg-success-soft' : 'bg-warning/10',
          )}
        >
          <p
            className={cn(
              'text-2xl font-bold tracking-tight',
              result.passed ? 'text-success' : 'text-warning',
            )}
          >
            {result.passed ? 'Passed' : 'Not quite yet'}: {result.scorePercent}%
          </p>
          <p className="mt-1 text-[15px] text-ink/85">
            {result.correctCount} of {result.total} correct.{' '}
            {result.passed
              ? 'Read the explanations below to lock in what you learned.'
              : `You need ${result.passPercent}% to pass. Read the explanations, then try again.`}
            {isPreview && ' (Preview: your result isn’t saved.)'}
          </p>
        </div>
      )}

      <ol className="space-y-6">
        {quiz.questions.map((question, index) => {
          const multiple = question.kind === 'multiple';
          const outcome = resultFor(question.id);
          const chosen = answers[question.id] ?? [];
          return (
            <li key={question.id}>
              <fieldset className="rounded-card bg-surface p-6 shadow-card">
                <legend className="sr-only">
                  Question {index + 1} of {quiz.questions.length}
                </legend>
                <p className="text-xs font-semibold tracking-wide text-muted uppercase" aria-hidden>
                  Question {index + 1} of {quiz.questions.length}
                </p>
                <p className="mt-2 text-[17px] leading-snug font-semibold text-ink">
                  {question.prompt}
                </p>
                {multiple && <p className="mt-1 text-sm text-muted">Choose all that apply.</p>}

                <div className="mt-4 space-y-2">
                  {question.options.map((option) => {
                    const selected = chosen.includes(option.id);
                    const isCorrect = outcome?.correctOptionIds.includes(option.id) ?? false;
                    const showRight = Boolean(outcome) && isCorrect;
                    const showWrong = Boolean(outcome) && selected && !isCorrect;
                    return (
                      <label
                        key={option.id}
                        className={cn(
                          'flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-[15px] transition-colors',
                          !outcome && selected && 'border-accent-text bg-accent-soft',
                          !outcome && !selected && 'border-line hover:bg-surface-2',
                          showRight && 'border-success bg-success-soft',
                          showWrong && 'border-danger bg-danger-soft',
                          outcome && !showRight && !showWrong && 'border-line opacity-70',
                          outcome && 'cursor-default',
                        )}
                      >
                        <input
                          type={multiple ? 'checkbox' : 'radio'}
                          name={`q-${question.id}`}
                          checked={selected}
                          disabled={Boolean(outcome)}
                          onChange={() => choose(question.id, option.id, multiple)}
                          className="mt-1 size-4 shrink-0 accent-[var(--accent-text)]"
                        />
                        <span className="flex-1 text-ink">{option.text}</span>
                        {showRight && (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-success">
                            <Check className="size-4" aria-hidden /> Correct answer
                          </span>
                        )}
                        {showWrong && (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-danger">
                            <X className="size-4" aria-hidden /> Your answer
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>

                {outcome && (
                  <div className="mt-4 rounded-xl bg-surface-2 px-4 py-3 text-[15px] leading-relaxed text-ink">
                    <p
                      className={cn(
                        'font-semibold',
                        outcome.correct ? 'text-success' : 'text-danger',
                      )}
                    >
                      {outcome.correct ? 'You got this one.' : 'Not this time.'}
                    </p>
                    <p className="mt-1 text-ink/85">{outcome.explanation}</p>
                  </div>
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>

      {submit.isError && (
        <FormAlert>
          {submit.error instanceof ApiRequestError
            ? submit.error.message
            : 'We couldn’t check your answers. Try again.'}
        </FormAlert>
      )}

      {result ? (
        <Button variant="secondary" onClick={retry}>
          <RotateCcw className="size-4" aria-hidden /> Try again
        </Button>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          <Button size="lg" onClick={check} disabled={!allAnswered || submit.isPending}>
            {submit.isPending && <Spinner />}
            Check my answers
          </Button>
          {!allAnswered && (
            <p className="text-sm text-muted">Answer every question to check your answers.</p>
          )}
        </div>
      )}
    </div>
  );
}
