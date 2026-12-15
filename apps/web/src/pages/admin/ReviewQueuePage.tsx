import { CheckCircle2, ExternalLink, Inbox } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { formatDuration, type ReviewQueueItem } from '@meridian/shared';
import { CourseCover } from '../../components/course/CourseCover';
import { TextAreaField } from '../../components/form/fields';
import { Button, buttonStyles } from '../../components/ui/button';
import { Dialog } from '../../components/ui/dialog';
import { Spinner } from '../../components/ui/loader';
import { useReviewDecision, useReviewQueue } from '../../features/admin/admin.api';
import { ApiRequestError } from '../../lib/api';
import { usePageTitle } from '../../lib/usePageTitle';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const fail = (e: unknown) =>
  toast.error(e instanceof ApiRequestError ? e.message : 'Something went wrong.');

/** Admins check every new course before it becomes public. */
export function ReviewQueuePage() {
  usePageTitle('Course reviews');
  const { data: courses, isPending } = useReviewQueue();
  const { approve, reject } = useReviewDecision();
  const [rejecting, setRejecting] = useState<ReviewQueueItem | null>(null);
  const [note, setNote] = useState('');

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-5 py-10 sm:px-8 sm:py-12">
      <header>
        <p className="text-sm font-semibold text-accent-text">Admin</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Course reviews
        </h1>
        <p className="mt-2 text-muted">
          Open each course as a learner would, check its lessons, then publish it or explain what
          should change.
        </p>
      </header>

      {isPending ? (
        <div className="h-32 animate-pulse rounded-card bg-surface" aria-hidden />
      ) : !courses || courses.length === 0 ? (
        <div className="rounded-card border border-dashed border-line px-6 py-16 text-center">
          <Inbox className="mx-auto size-8 text-muted" aria-hidden />
          <p className="mt-3 text-lg font-bold text-ink">Nothing to review</p>
          <p className="mt-1 text-muted">New submissions will appear here, oldest first.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {courses.map((course) => (
            <li
              key={course.id}
              className="flex flex-col gap-5 rounded-card bg-surface p-4 shadow-card sm:flex-row"
            >
              <CourseCover
                slug={course.slug}
                color={course.category.color}
                imageUrl={course.coverImageUrl}
                className="w-full shrink-0 sm:w-52"
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="text-lg font-bold tracking-tight text-ink">{course.title}</p>
                <p className="mt-1 text-sm text-muted">
                  by {course.instructor.name} · {course.category.name} · {course.lessonCount}{' '}
                  lessons · {formatDuration(course.totalDurationSec)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Submitted {dateFormat.format(new Date(course.submittedAt))}
                </p>
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <Link
                    to={`/learn/${course.slug}`}
                    target="_blank"
                    rel="noopener"
                    className={buttonStyles('secondary', 'sm')}
                  >
                    <ExternalLink className="size-4" aria-hidden /> Review lessons
                  </Link>
                  <Button
                    size="sm"
                    disabled={approve.isPending}
                    onClick={() =>
                      approve.mutate(course.id, {
                        onSuccess: () => toast.success(`“${course.title}” is now published`),
                        onError: fail,
                      })
                    }
                  >
                    <CheckCircle2 className="size-4" aria-hidden /> Publish
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setRejecting(course)}>
                    Request changes
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={rejecting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRejecting(null);
            setNote('');
          }
        }}
        title="Request changes"
        description="The instructor sees this note in the Studio. Be specific and kind: say what to change and why."
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!rejecting) return;
            reject.mutate(
              { id: rejecting.id, note },
              {
                onSuccess: () => {
                  toast.success('Sent back to the instructor');
                  setRejecting(null);
                  setNote('');
                },
                onError: fail,
              },
            );
          }}
        >
          <TextAreaField
            label="Note for the instructor"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            hint="At least 10 characters."
            autoFocus
            maxLength={2000}
          />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={note.trim().length < 10 || reject.isPending}>
              {reject.isPending && <Spinner />}
              Send back
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
