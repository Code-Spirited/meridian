import { CheckCircle2, Circle, Send } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button, buttonStyles } from '../../components/ui/button';
import { Dialog } from '../../components/ui/dialog';
import { Spinner } from '../../components/ui/loader';
import { useCourseMutations } from '../../features/studio/studio.api';
import { ApiRequestError } from '../../lib/api';
import { cn } from '../../lib/cn';
import { useStudioCourseContext } from './StudioCourseLayout';

const fail = (e: unknown) =>
  toast.error(e instanceof ApiRequestError ? e.message : 'Something went wrong.');

export function CoursePublishPage() {
  const course = useStudioCourseContext();
  const { submit, deleteCourse } = useCourseMutations(course.id);
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ready = course.checklist.every((c) => c.ok);
  const canSubmit = course.status === 'draft' || course.status === 'rejected';
  const deletable = !course.publishedAt && course.status !== 'in_review';

  return (
    <div className="space-y-6">
      <section className="rounded-card bg-surface p-6 shadow-card sm:p-8">
        {course.status === 'published' && (
          <>
            <h2 className="text-lg font-bold text-ink">This course is live</h2>
            <p className="mt-2 text-muted">
              Learners can find and take it. Changes you make are visible right away, so preview
              them first.
            </p>
            <Link to={`/courses/${course.slug}`} className={cn(buttonStyles('secondary'), 'mt-5')}>
              Open the public course page
            </Link>
          </>
        )}
        {course.status === 'in_review' && (
          <>
            <h2 className="text-lg font-bold text-ink">Waiting for review</h2>
            <p className="mt-2 text-muted">
              Our team is checking the course. You’ll see the result here. You can keep improving it
              in the meantime.
            </p>
          </>
        )}
        {canSubmit && (
          <>
            {course.status === 'rejected' && course.reviewNote && (
              <div className="mb-6 rounded-xl bg-danger/8 px-4 py-3" role="note">
                <p className="text-sm font-semibold text-danger">The reviewer asked for changes</p>
                <p className="mt-1 text-[15px] whitespace-pre-wrap text-ink">{course.reviewNote}</p>
              </div>
            )}
            <h2 className="text-lg font-bold text-ink">Ready to publish?</h2>
            <p className="mt-1 text-sm text-muted">
              Every item must be done before the course can be reviewed.
            </p>
            <ul className="mt-5 space-y-3">
              {course.checklist.map((item) => (
                <li key={item.id} className="flex items-center gap-3 text-[15px]">
                  {item.ok ? (
                    <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />
                  ) : (
                    <Circle className="size-5 shrink-0 text-line" strokeWidth={2.5} aria-hidden />
                  )}
                  <span className={item.ok ? 'text-muted' : 'text-ink'}>
                    <span className="sr-only">{item.ok ? 'Done: ' : 'To do: '}</span>
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
            <Button
              size="lg"
              className="mt-6"
              disabled={!ready || submit.isPending}
              onClick={() =>
                submit.mutate(undefined, {
                  onSuccess: () => toast.success('Submitted for review'),
                  onError: fail,
                })
              }
            >
              {submit.isPending ? <Spinner /> : <Send className="size-4" aria-hidden />}
              {course.status === 'rejected' ? 'Submit again' : 'Submit for review'}
            </Button>
          </>
        )}
      </section>

      {deletable && (
        <section className="rounded-card border border-danger/25 bg-surface p-6 shadow-card sm:p-8">
          <h2 className="text-lg font-bold text-danger">Delete this course</h2>
          <p className="mt-1 text-sm text-muted">
            Only courses that were never published can be deleted.
          </p>
          <Button variant="danger" className="mt-5" onClick={() => setConfirmDelete(true)}>
            Delete course
          </Button>
          <Dialog
            open={confirmDelete}
            onOpenChange={setConfirmDelete}
            title="Delete this course?"
            description={`“${course.title}”, its lessons and uploaded files will be deleted permanently.`}
          >
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
                Keep it
              </Button>
              <Button
                variant="danger"
                disabled={deleteCourse.isPending}
                onClick={() =>
                  deleteCourse.mutate(undefined, {
                    onSuccess: () => {
                      toast.success('Course deleted');
                      navigate('/studio', { replace: true });
                    },
                    onError: fail,
                  })
                }
              >
                Delete permanently
              </Button>
            </div>
          </Dialog>
        </section>
      )}
    </div>
  );
}
