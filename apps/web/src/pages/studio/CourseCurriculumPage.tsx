import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FileText,
  ListChecks,
  Pencil,
  PlayCircle,
  Plus,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { formatDuration, type LessonType } from '@meridian/shared';
import { Button } from '../../components/ui/button';
import { Dialog } from '../../components/ui/dialog';
import { Spinner } from '../../components/ui/loader';
import { useCourseMutations } from '../../features/studio/studio.api';
import { ApiRequestError } from '../../lib/api';
import { useStudioCourseContext } from './StudioCourseLayout';
import { plural } from '../../lib/plural';

const typeIcon: Record<LessonType, LucideIcon> = {
  article: FileText,
  quiz: ListChecks,
  video: PlayCircle,
};
const typeLabel: Record<LessonType, string> = { article: 'Article', quiz: 'Quiz', video: 'Video' };
const fail = (e: unknown) =>
  toast.error(e instanceof ApiRequestError ? e.message : 'Something went wrong.');

/** A small icon button with a visible tooltip and an accessible name. */
function IconButton({
  label,
  icon: Icon,
  onClick,
  disabled,
  danger,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid size-9 place-items-center rounded-lg text-muted transition-colors disabled:opacity-30 ${danger ? 'hover:bg-danger/10 hover:text-danger' : 'hover:bg-surface-2 hover:text-ink'}`}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  );
}

function AddLessonForm({ sectionId, onDone }: { sectionId: string; onDone: () => void }) {
  const course = useStudioCourseContext();
  const { addLesson } = useCourseMutations(course.id);
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<LessonType>('article');
  return (
    <form
      className="flex flex-col gap-3 rounded-xl bg-surface-2 p-4 sm:flex-row sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        addLesson.mutate(
          { sectionId, title, type },
          {
            onSuccess: (r) => navigate(`/studio/courses/${course.id}/lessons/${r.lessonId}`),
            onError: fail,
          },
        );
      }}
    >
      <label className="flex-1 space-y-1.5">
        <span className="text-sm font-semibold text-ink">Lesson title</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
          maxLength={120}
          className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] text-ink focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
        />
      </label>
      <label className="space-y-1.5">
        <span className="text-sm font-semibold text-ink">Type</span>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as LessonType)}
          className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-[15px] text-ink focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none sm:w-36"
        >
          <option value="article">Article</option>
          <option value="video">Video</option>
          <option value="quiz">Quiz</option>
        </select>
      </label>
      <div className="flex gap-2">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={!title.trim() || addLesson.isPending}>
          {addLesson.isPending && <Spinner />}
          Add lesson
        </Button>
      </div>
    </form>
  );
}

export function CourseCurriculumPage() {
  const course = useStudioCourseContext();
  const m = useCourseMutations(course.id);
  const [newSection, setNewSection] = useState('');
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; title: string } | null>(null);
  const [confirm, setConfirm] = useState<{
    kind: 'section' | 'lesson';
    id: string;
    title: string;
  } | null>(null);
  const busy = m.moveSection.isPending || m.moveLesson.isPending;
  const allLessons = course.sections.flatMap((s) => s.lessons);

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted">
        {plural(course.sections.length, 'section')} · {plural(allLessons.length, 'lesson')} ·{' '}
        {formatDuration(course.totalDurationSec)}. Use the arrows to reorder; lessons move between
        sections at the edges.
      </p>

      {course.sections.map((section, sIndex) => (
        <section
          key={section.id}
          className="rounded-card bg-surface shadow-card"
          aria-labelledby={`section-${section.id}`}
        >
          <div className="flex items-center gap-2 border-b border-line px-5 py-4">
            {renaming?.id === section.id ? (
              <form
                className="flex flex-1 gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  m.renameSection.mutate(
                    { sectionId: section.id, title: renaming.title },
                    { onSuccess: () => setRenaming(null), onError: fail },
                  );
                }}
              >
                <label className="sr-only" htmlFor={`rename-${section.id}`}>
                  Section title
                </label>
                <input
                  id={`rename-${section.id}`}
                  value={renaming.title}
                  onChange={(e) => setRenaming({ id: section.id, title: e.target.value })}
                  autoFocus
                  maxLength={120}
                  className="h-10 flex-1 rounded-xl border border-line bg-surface px-3 text-[15px] font-semibold text-ink focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
                />
                <Button type="submit" size="sm" disabled={!renaming.title.trim()}>
                  Save
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setRenaming(null)}>
                  Cancel
                </Button>
              </form>
            ) : (
              <>
                <h2 id={`section-${section.id}`} className="flex-1 font-bold text-ink">
                  <span className="mr-2 text-muted">Section {sIndex + 1}</span>
                  {section.title}
                </h2>
                <IconButton
                  label={`Move section ${section.title} up`}
                  icon={ChevronUp}
                  disabled={sIndex === 0 || busy}
                  onClick={() =>
                    m.moveSection.mutate(
                      { sectionId: section.id, direction: 'up' },
                      { onError: fail },
                    )
                  }
                />
                <IconButton
                  label={`Move section ${section.title} down`}
                  icon={ChevronDown}
                  disabled={sIndex === course.sections.length - 1 || busy}
                  onClick={() =>
                    m.moveSection.mutate(
                      { sectionId: section.id, direction: 'down' },
                      { onError: fail },
                    )
                  }
                />
                <IconButton
                  label={`Rename section ${section.title}`}
                  icon={Pencil}
                  onClick={() => setRenaming({ id: section.id, title: section.title })}
                />
                <IconButton
                  label={`Delete section ${section.title}`}
                  icon={Trash2}
                  danger
                  onClick={() =>
                    setConfirm({ kind: 'section', id: section.id, title: section.title })
                  }
                />
              </>
            )}
          </div>

          <ul className="divide-y divide-line/70">
            {section.lessons.map((lesson) => {
              const Icon = typeIcon[lesson.type];
              const position = allLessons.findIndex((l) => l.id === lesson.id);
              return (
                <li key={lesson.id} className="flex items-center gap-3 px-5 py-3">
                  <Icon className="size-4 shrink-0 text-muted" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/studio/courses/${course.id}/lessons/${lesson.id}`}
                      className="font-medium text-ink hover:underline"
                    >
                      {lesson.title}
                    </Link>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      <span>
                        {typeLabel[lesson.type]} ·{' '}
                        {lesson.durationSec ? formatDuration(lesson.durationSec) : '—'}
                      </span>
                      {lesson.isPreview && (
                        <span className="font-semibold text-accent-text">Free preview</span>
                      )}
                      {lesson.problem && (
                        <span className="inline-flex items-center gap-1 font-semibold text-warning">
                          <AlertTriangle className="size-3.5" aria-hidden /> {lesson.problem}
                        </span>
                      )}
                    </p>
                  </div>
                  <IconButton
                    label={`Move ${lesson.title} up`}
                    icon={ChevronUp}
                    disabled={position === 0 || busy}
                    onClick={() =>
                      m.moveLesson.mutate(
                        { lessonId: lesson.id, direction: 'up' },
                        { onError: fail },
                      )
                    }
                  />
                  <IconButton
                    label={`Move ${lesson.title} down`}
                    icon={ChevronDown}
                    disabled={position === allLessons.length - 1 || busy}
                    onClick={() =>
                      m.moveLesson.mutate(
                        { lessonId: lesson.id, direction: 'down' },
                        { onError: fail },
                      )
                    }
                  />
                  <IconButton
                    label={`Delete ${lesson.title}`}
                    icon={Trash2}
                    danger
                    onClick={() =>
                      setConfirm({ kind: 'lesson', id: lesson.id, title: lesson.title })
                    }
                  />
                </li>
              );
            })}
          </ul>

          <div className="px-5 py-4">
            {addingTo === section.id ? (
              <AddLessonForm sectionId={section.id} onDone={() => setAddingTo(null)} />
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setAddingTo(section.id)}>
                <Plus className="size-4" aria-hidden /> Add lesson
              </Button>
            )}
          </div>
        </section>
      ))}

      <form
        className="flex flex-col gap-3 rounded-card border border-dashed border-line p-5 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          m.addSection.mutate(newSection, { onSuccess: () => setNewSection(''), onError: fail });
        }}
      >
        <label className="flex-1 space-y-1.5">
          <span className="text-sm font-semibold text-ink">
            {course.sections.length === 0 ? 'Start with a first section' : 'New section'}
          </span>
          <input
            value={newSection}
            onChange={(e) => setNewSection(e.target.value)}
            placeholder="e.g. Getting started"
            maxLength={120}
            className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] text-ink placeholder:text-muted/70 focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
          />
        </label>
        <Button
          type="submit"
          variant="secondary"
          disabled={!newSection.trim() || m.addSection.isPending}
        >
          <Plus className="size-4" aria-hidden /> Add section
        </Button>
      </form>

      <Dialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm?.kind === 'section' ? 'Delete this section?' : 'Delete this lesson?'}
        description={
          confirm?.kind === 'section'
            ? `“${confirm.title}” and all its lessons (including uploaded videos) will be deleted. This can’t be undone.`
            : `“${confirm?.title}” and any uploaded video will be deleted. This can’t be undone.`
        }
      >
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirm(null)}>
            Keep it
          </Button>
          <Button
            variant="danger"
            disabled={m.deleteSection.isPending || m.deleteLesson.isPending}
            onClick={() => {
              if (!confirm) return;
              const done = { onSuccess: () => setConfirm(null), onError: fail };
              if (confirm.kind === 'section') m.deleteSection.mutate(confirm.id, done);
              else m.deleteLesson.mutate(confirm.id, done);
            }}
          >
            Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
