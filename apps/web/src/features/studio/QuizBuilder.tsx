import { ChevronDown, ChevronUp, Plus, Trash2, X } from 'lucide-react';
import type { QuizQuestionInput } from '@meridian/shared';
import { Button } from '../../components/ui/button';
import { cn } from '../../lib/cn';

export interface QuizDraft {
  passPercent: number;
  questions: QuizQuestionInput[];
}

const inputClass =
  'w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] text-ink placeholder:text-muted/70 focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none';

const blankQuestion = (): QuizQuestionInput => ({
  prompt: '',
  kind: 'single',
  options: ['', ''],
  correctOptionIndexes: [0],
  explanation: '',
});

/**
 * Builds a quiz: questions, answer options, the correct answer(s), and an explanation shown
 * to learners after they answer (the explanation is where much of the learning happens).
 */
export function QuizBuilder({
  value,
  onChange,
  errors,
}: {
  value: QuizDraft;
  onChange: (value: QuizDraft) => void;
  errors: Record<number, string>;
}) {
  const setQuestion = (index: number, q: QuizQuestionInput) =>
    onChange({ ...value, questions: value.questions.map((old, i) => (i === index ? q : old)) });
  const move = (index: number, to: number) => {
    const questions = [...value.questions];
    const [item] = questions.splice(index, 1);
    questions.splice(to, 0, item!);
    onChange({ ...value, questions });
  };

  return (
    <div className="space-y-6">
      <label className="flex max-w-xs items-center gap-3">
        <span className="text-sm font-semibold text-ink">Pass mark</span>
        <input
          type="number"
          min={0}
          max={100}
          value={value.passPercent}
          onChange={(e) =>
            onChange({
              ...value,
              passPercent: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
            })
          }
          className={cn(inputClass, 'h-11 w-24')}
        />
        <span className="text-sm text-muted">%</span>
      </label>

      <ol className="space-y-5">
        {value.questions.map((q, qi) => (
          <li key={qi} className="rounded-card border border-line bg-surface p-5 sm:p-6">
            <fieldset className="space-y-4">
              <legend className="flex w-full items-center justify-between gap-2">
                <span className="text-sm font-bold tracking-wide text-muted uppercase">
                  Question {qi + 1}
                </span>
                <span className="flex gap-1">
                  <button
                    type="button"
                    aria-label={`Move question ${qi + 1} up`}
                    disabled={qi === 0}
                    onClick={() => move(qi, qi - 1)}
                    className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 disabled:opacity-30"
                  >
                    <ChevronUp className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move question ${qi + 1} down`}
                    disabled={qi === value.questions.length - 1}
                    onClick={() => move(qi, qi + 1)}
                    className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 disabled:opacity-30"
                  >
                    <ChevronDown className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete question ${qi + 1}`}
                    onClick={() =>
                      onChange({ ...value, questions: value.questions.filter((_, i) => i !== qi) })
                    }
                    className="grid size-8 place-items-center rounded-lg text-muted hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </span>
              </legend>

              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-ink">Question</span>
                <textarea
                  value={q.prompt}
                  maxLength={500}
                  onChange={(e) => setQuestion(qi, { ...q, prompt: e.target.value })}
                  className={cn(inputClass, 'min-h-20 py-3')}
                />
              </label>

              <label className="flex items-center gap-3">
                <span className="text-sm font-semibold text-ink">Answers</span>
                <select
                  value={q.kind}
                  onChange={(e) => {
                    const kind = e.target.value as 'single' | 'multiple';
                    setQuestion(qi, {
                      ...q,
                      kind,
                      correctOptionIndexes:
                        kind === 'single'
                          ? q.correctOptionIndexes.slice(0, 1)
                          : q.correctOptionIndexes,
                    });
                  }}
                  className={cn(inputClass, 'h-10 w-auto px-3 text-sm')}
                >
                  <option value="single">One correct answer</option>
                  <option value="multiple">Several correct answers</option>
                </select>
              </label>

              <ul className="space-y-2" aria-label="Answer options">
                {q.options.map((option, oi) => {
                  const correct = q.correctOptionIndexes.includes(oi);
                  return (
                    <li key={oi} className="flex items-center gap-2">
                      <label
                        className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-1 text-xs font-semibold text-muted"
                        title="Correct answer"
                      >
                        <input
                          type={q.kind === 'single' ? 'radio' : 'checkbox'}
                          name={`correct-${qi}`}
                          checked={correct}
                          onChange={() =>
                            setQuestion(qi, {
                              ...q,
                              correctOptionIndexes:
                                q.kind === 'single'
                                  ? [oi]
                                  : correct
                                    ? q.correctOptionIndexes.filter((i) => i !== oi)
                                    : [...q.correctOptionIndexes, oi].sort(),
                            })
                          }
                          className="size-4 accent-[var(--success)]"
                        />
                        <span className="sr-only">Mark option {oi + 1} as correct</span>
                      </label>
                      <label className="sr-only" htmlFor={`q${qi}-o${oi}`}>
                        Option {oi + 1}
                      </label>
                      <input
                        id={`q${qi}-o${oi}`}
                        value={option}
                        maxLength={300}
                        placeholder={`Option ${oi + 1}`}
                        onChange={(e) =>
                          setQuestion(qi, {
                            ...q,
                            options: q.options.map((o, i) => (i === oi ? e.target.value : o)),
                          })
                        }
                        className={cn(inputClass, 'h-11', correct && 'border-success')}
                      />
                      <button
                        type="button"
                        aria-label={`Remove option ${oi + 1}`}
                        disabled={q.options.length <= 2}
                        onClick={() =>
                          setQuestion(qi, {
                            ...q,
                            options: q.options.filter((_, i) => i !== oi),
                            // Keep the correct-answer marks pointing at the same options.
                            correctOptionIndexes: q.correctOptionIndexes
                              .filter((i) => i !== oi)
                              .map((i) => (i > oi ? i - 1 : i)),
                          })
                        }
                        className="grid size-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-danger/10 hover:text-danger disabled:opacity-30"
                      >
                        <X className="size-4" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="text-xs text-muted">
                Select the circle or box next to the correct answer
                {q.kind === 'multiple' ? 's' : ''}.
              </p>
              {q.options.length < 8 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setQuestion(qi, { ...q, options: [...q.options, ''] })}
                >
                  <Plus className="size-4" aria-hidden /> Add option
                </Button>
              )}

              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-ink">Explanation</span>
                <span className="block text-[13px] text-muted">
                  Shown after answering. Explain why the right answer is right.
                </span>
                <textarea
                  value={q.explanation}
                  maxLength={1000}
                  onChange={(e) => setQuestion(qi, { ...q, explanation: e.target.value })}
                  className={cn(inputClass, 'min-h-20 py-3')}
                />
              </label>
              {errors[qi] && (
                <p className="text-[13px] font-medium text-danger" role="alert">
                  {errors[qi]}
                </p>
              )}
            </fieldset>
          </li>
        ))}
      </ol>

      {value.questions.length < 50 && (
        <Button
          variant="secondary"
          onClick={() => onChange({ ...value, questions: [...value.questions, blankQuestion()] })}
        >
          <Plus className="size-4" aria-hidden /> Add question
        </Button>
      )}
    </div>
  );
}
