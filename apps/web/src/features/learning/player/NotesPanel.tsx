import { NotebookPen, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { NOTE_MAX } from '@meridian/shared';
import { Button } from '../../../components/ui/button';
import { Spinner } from '../../../components/ui/loader';
import { ApiRequestError } from '../../../lib/api';
import { useNoteMutations, useNotes } from '../learning.api';

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const errorMessage = (e: unknown) =>
  e instanceof ApiRequestError ? e.message : 'Something went wrong. Try again.';

/** Private notes for this lesson. Only the learner can see them. */
export function NotesPanel({ slug, lessonId }: { slug: string; lessonId: string }) {
  const { data: notes, isPending } = useNotes(slug, lessonId, true);
  const { add, update, remove } = useNoteMutations(slug, lessonId);
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  return (
    <section
      aria-labelledby="notes-title"
      className="rounded-card bg-surface p-6 shadow-card sm:p-8"
    >
      <h2
        id="notes-title"
        className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink"
      >
        <NotebookPen className="size-5 text-muted" aria-hidden /> Your notes
      </h2>
      <p className="mt-1 text-sm text-muted">
        Private to you. Writing ideas in your own words helps them stick.
      </p>

      {isPending ? (
        <div className="mt-5 h-16 animate-pulse rounded-xl bg-surface-2" aria-hidden />
      ) : notes && notes.length > 0 ? (
        <ul className="mt-5 space-y-3">
          {notes.map((note) => (
            <li key={note.id} className="rounded-xl border border-line p-4">
              {editingId === note.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    update.mutate(
                      { id: note.id, body: editText },
                      {
                        onSuccess: () => setEditingId(null),
                        onError: (err) => toast.error(errorMessage(err)),
                      },
                    );
                  }}
                  className="space-y-3"
                >
                  <label className="sr-only" htmlFor={`edit-${note.id}`}>
                    Edit note
                  </label>
                  <textarea
                    id={`edit-${note.id}`}
                    value={editText}
                    maxLength={NOTE_MAX}
                    onChange={(e) => setEditText(e.target.value)}
                    className="min-h-24 w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-[15px] text-ink focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
                    autoFocus
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={!editText.trim() || update.isPending}>
                      Save
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-ink">
                    {note.body}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-xs text-muted">
                      {timeFormat.format(new Date(note.updatedAt))}
                    </p>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        aria-label="Edit note"
                        onClick={() => {
                          setEditingId(note.id);
                          setEditText(note.body);
                        }}
                        className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
                      >
                        <Pencil className="size-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete note"
                        onClick={() =>
                          remove.mutate(note.id, {
                            onSuccess: () => toast.success('Note deleted'),
                            onError: (err) => toast.error(errorMessage(err)),
                          })
                        }
                        className="grid size-8 place-items-center rounded-lg text-muted hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      <form
        className="mt-5 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate(draft, {
            onSuccess: () => setDraft(''),
            onError: (err) => toast.error(errorMessage(err)),
          });
        }}
      >
        <label htmlFor={`new-note-${lessonId}`} className="sr-only">
          New note
        </label>
        <textarea
          id={`new-note-${lessonId}`}
          value={draft}
          maxLength={NOTE_MAX}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write a note about this lesson…"
          className="min-h-24 w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-[15px] text-ink placeholder:text-muted/80 focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted tabular-nums">
            {draft.length > NOTE_MAX * 0.8 && `${draft.length} / ${NOTE_MAX.toLocaleString()}`}
          </span>
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            disabled={!draft.trim() || add.isPending}
          >
            {add.isPending && <Spinner />}
            Save note
          </Button>
        </div>
      </form>
    </section>
  );
}
