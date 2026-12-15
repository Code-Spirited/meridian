import { ArrowUp, Info, RotateCcw, Sparkles, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TUTOR_MESSAGE_MAX, type LessonType } from '@meridian/shared';
import { Button } from '../../components/ui/button';
import { Markdown } from '../../components/ui/markdown';
import { cn } from '../../lib/cn';
import { useTutorChat, useTutorStatus, type TutorMessage } from './tutor.api';

const suggestionsFor = (type: LessonType) =>
  type === 'quiz'
    ? [
        'Explain the idea behind question 1',
        'Give me a hint, not the answer',
        'What should I review first?',
      ]
    : [
        'Explain this lesson in simple words',
        'Give me a real-life example',
        'Quiz me on this lesson',
      ];

function Bubble({ message }: { message: TutorMessage }) {
  if (message.role === 'user') {
    return (
      <li className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-[15px] whitespace-pre-wrap text-bg">
        <span className="sr-only">You asked: </span>
        {message.content}
      </li>
    );
  }
  return (
    <li className="max-w-full" aria-busy={message.state === 'streaming'}>
      <div className="flex gap-3">
        <span
          className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-text"
          aria-hidden
        >
          <Sparkles className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <span className="sr-only">Tutor: </span>
          {message.state === 'error' ? (
            <p className="text-[15px] text-danger">{message.content}</p>
          ) : message.content ? (
            <Markdown className="text-[15px]">{message.content}</Markdown>
          ) : (
            <p className="flex items-center gap-1.5 pt-1.5" aria-label="Thinking">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="size-1.5 animate-bounce rounded-full bg-muted"
                  style={{ animationDelay: `${delay}ms` }}
                  aria-hidden
                />
              ))}
            </p>
          )}
          {message.state === 'stopped' && <p className="mt-1 text-xs text-muted">Stopped.</p>}
        </div>
      </div>
    </li>
  );
}

/**
 * "Ask the tutor": an AI that answers from this lesson's own content. It says clearly that AI
 * can be wrong, and points to the Q&A, where real people answer.
 */
export function TutorPanel({
  slug,
  lessonId,
  lessonType,
}: {
  slug: string;
  lessonId: string;
  lessonType: LessonType;
}) {
  const { data: status, isPending } = useTutorStatus(slug, lessonId);
  const { messages, busy, ask, stop, clear } = useTutorChat(slug, lessonId);
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLOListElement>(null);
  const last = messages.at(-1);

  // Keep the newest words in view while the answer streams in.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [last?.content, messages.length]);

  if (isPending || !status) {
    return <div className="h-40 animate-pulse rounded-card bg-surface" aria-hidden />;
  }

  const outOfQuestions = status.remaining <= 0 && !busy;
  const send = (text: string) => {
    if (!text.trim() || busy || outOfQuestions) return;
    void ask(text);
    setDraft('');
  };

  return (
    <section
      aria-labelledby="tutor-title"
      className="rounded-card bg-surface p-6 shadow-card sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="tutor-title"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink"
          >
            <Sparkles className="size-5 text-accent-text" aria-hidden /> Ask the tutor
          </h2>
          <p className="mt-1 text-sm text-muted">Answers are based on this lesson.</p>
        </div>
        {status.enabled && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted tabular-nums">
              {status.remaining} of {status.dailyLimit} questions left today
            </span>
            {messages.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clear}
                aria-label="Start a new conversation"
              >
                <RotateCcw className="size-4" aria-hidden /> New
              </Button>
            )}
          </div>
        )}
      </div>

      {!status.enabled ? (
        <p className="mt-5 rounded-xl bg-surface-2 px-4 py-3 text-sm text-muted">
          The tutor isn’t switched on yet. Meanwhile, the lesson’s Q&A below is a great place to
          ask.
        </p>
      ) : (
        <>
          {messages.length === 0 ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {suggestionsFor(lessonType).map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={outOfQuestions}
                  onClick={() => send(s)}
                  className="rounded-full border border-line px-3.5 py-2 text-sm text-ink transition-colors hover:border-accent hover:bg-accent-soft disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
          ) : (
            <ol
              ref={listRef}
              aria-label="Conversation with the tutor"
              className="mt-5 max-h-[32rem] space-y-5 overflow-y-auto overscroll-contain pr-1"
            >
              {messages.map((m) => (
                <Bubble key={m.id} message={m} />
              ))}
            </ol>
          )}

          {/* Screen readers hear one short update, not every word as it streams in. */}
          <p className="sr-only" aria-live="polite">
            {busy
              ? 'The tutor is answering…'
              : last?.role === 'assistant' && last.state === 'done'
                ? 'Answer ready.'
                : ''}
          </p>

          {outOfQuestions ? (
            <p className="mt-5 rounded-xl bg-surface-2 px-4 py-3 text-sm text-muted">
              You’ve used today’s tutor questions. They come back tomorrow; the Q&A below is always
              open.
            </p>
          ) : (
            <form
              className="mt-5"
              onSubmit={(e) => {
                e.preventDefault();
                send(draft);
              }}
            >
              <label htmlFor={`tutor-input-${lessonId}`} className="sr-only">
                Your question for the tutor
              </label>
              <div className="flex items-end gap-2 rounded-2xl border border-line bg-surface p-2 focus-within:border-accent-text focus-within:ring-4 focus-within:ring-accent/20">
                <textarea
                  id={`tutor-input-${lessonId}`}
                  value={draft}
                  rows={1}
                  maxLength={TUTOR_MESSAGE_MAX}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    // Enter sends; Shift+Enter makes a new line.
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send(draft);
                    }
                  }}
                  placeholder="Ask anything about this lesson…"
                  className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-[15px] text-ink [field-sizing:content] placeholder:text-muted/80 focus:outline-none"
                />
                {busy ? (
                  <button
                    type="button"
                    onClick={stop}
                    aria-label="Stop the answer"
                    className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink text-bg"
                  >
                    <Square className="size-3.5 fill-current" aria-hidden />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    aria-label="Send question"
                    className={cn(
                      'grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-ink transition-opacity',
                      !draft.trim() && 'opacity-40',
                    )}
                  >
                    <ArrowUp className="size-5" aria-hidden />
                  </button>
                )}
              </div>
            </form>
          )}

          <p className="mt-3 flex items-start gap-1.5 text-xs text-muted">
            <Info className="mt-px size-3.5 shrink-0" aria-hidden />
            AI can make mistakes. Check important points against the lesson, or ask people in the
            Q&A.
          </p>
        </>
      )}
    </section>
  );
}
