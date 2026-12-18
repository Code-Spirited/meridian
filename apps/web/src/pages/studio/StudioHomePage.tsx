import { MessagesSquare, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { formatDuration } from '@meridian/shared';
import { CourseCover } from '../../components/course/CourseCover';
import { StatusBadge } from '../../components/course/StatusBadge';
import { FormAlert, TextField } from '../../components/form/fields';
import { Button, buttonStyles } from '../../components/ui/button';
import { Dialog } from '../../components/ui/dialog';
import { Spinner } from '../../components/ui/loader';
import { useCategories } from '../../features/catalog/catalog.api';
import { useCreateCourse, useStudioCourses } from '../../features/studio/studio.api';
import { ApiRequestError } from '../../lib/api';
import { usePageTitle } from '../../lib/usePageTitle';
import { plural } from '../../lib/plural';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

function NewCourseDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: categories = [] } = useCategories();
  const create = useCreateCourse();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="New course"
      description="You can change everything later."
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          create.mutate(
            { title, categorySlug: category },
            {
              onSuccess: (course) => {
                onOpenChange(false);
                navigate(`/studio/courses/${course.id}/details`);
              },
              onError: (err) =>
                setError(
                  err instanceof ApiRequestError
                    ? (err.fieldIssues[0]?.message ?? err.message)
                    : 'Something went wrong.',
                ),
            },
          );
        }}
      >
        {error && <FormAlert>{error}</FormAlert>}
        <TextField
          label="Course title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
          maxLength={120}
          hint="At least 5 characters."
        />
        <div className="space-y-1.5">
          <label htmlFor="new-course-category" className="text-sm font-semibold text-ink">
            Category
          </label>
          <select
            id="new-course-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-[15px] text-ink focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
          >
            <option value="">Choose a category</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending || title.trim().length < 5 || !category}>
            {create.isPending && <Spinner />}
            Create course
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function StudioHomePage() {
  usePageTitle('Studio');
  const { data: courses, isPending, isError, refetch } = useStudioCourses();
  const [open, setOpen] = useState(false);

  return (
    <div className="page-frame space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Studio</h1>
          <p className="mt-2 text-muted">Build, improve and publish your courses.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/studio/questions" className={buttonStyles('secondary')}>
            <MessagesSquare className="size-4" aria-hidden /> Learner questions
          </Link>
          <Button onClick={() => setOpen(true)}>
            <Plus className="size-4" aria-hidden /> New course
          </Button>
        </div>
      </header>

      {isError ? (
        <FormAlert>
          Couldn’t load your courses.{' '}
          <button type="button" className="underline" onClick={() => refetch()}>
            Try again
          </button>
        </FormAlert>
      ) : isPending ? (
        <div className="space-y-3" aria-hidden>
          {[0, 1].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-card bg-surface" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-card border border-dashed border-line px-6 py-16 text-center">
          <p className="text-lg font-bold text-ink">Your first course starts here</p>
          <p className="mx-auto mt-2 max-w-sm text-muted">
            Give it a working title and a category. Everything else can be added step by step.
          </p>
          <Button className="mt-6" onClick={() => setOpen(true)}>
            <Plus className="size-4" aria-hidden /> New course
          </Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {courses.map((course) => (
            <li key={course.id}>
              <Link
                to={`/studio/courses/${course.id}/details`}
                className="flex flex-col gap-4 rounded-card bg-surface p-3 shadow-card transition-shadow hover:shadow-float sm:flex-row sm:items-center"
              >
                <CourseCover
                  slug={course.slug}
                  color={course.category.color}
                  imageUrl={course.coverImageUrl}
                  className="w-full shrink-0 sm:w-48"
                />
                <div className="min-w-0 flex-1 px-2 pb-2 sm:p-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={course.status} />
                    <span className="text-xs text-muted">
                      Updated {dateFormat.format(new Date(course.updatedAt))}
                    </span>
                  </div>
                  <p className="mt-2 truncate text-lg font-bold tracking-tight text-ink">
                    {course.title}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {course.category.name} · {plural(course.lessonCount, 'lesson')} ·{' '}
                    {formatDuration(course.totalDurationSec)}
                    {course.status === 'published' && ` · ${course.enrollmentCount} learners`}
                  </p>
                  {course.status === 'rejected' && course.reviewNote && (
                    <p className="mt-2 line-clamp-2 text-sm text-danger">
                      Reviewer: {course.reviewNote}
                    </p>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <NewCourseDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
