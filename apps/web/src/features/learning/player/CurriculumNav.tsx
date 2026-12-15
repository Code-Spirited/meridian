import { CheckCircle2, Circle, FileText, ListChecks, Lock, PlayCircle } from 'lucide-react';
import { Link } from 'react-router';
import {
  formatDuration,
  type EnrollmentInfo,
  type LessonType,
  type SectionOutline,
} from '@meridian/shared';
import { cn } from '../../../lib/cn';

const typeIcon: Record<LessonType, typeof FileText> = {
  article: FileText,
  quiz: ListChecks,
  video: PlayCircle,
};
const typeLabel: Record<LessonType, string> = { article: 'Reading', quiz: 'Quiz', video: 'Video' };

/**
 * The course outline beside the lesson (reference design 3): sections with their length,
 * and each lesson's status: done ✓, current, not started ○, or locked 🔒 for visitors.
 * Status is shown with icons AND text for screen readers, never by color alone.
 */
export function CurriculumNav({
  slug,
  sections,
  enrollment,
  currentLessonId,
  onNavigate,
  isStaff = false,
}: {
  slug: string;
  sections: SectionOutline[];
  enrollment: EnrollmentInfo | null;
  currentLessonId: string;
  onNavigate?: () => void;
  /** Instructors and admins can open every lesson, so nothing is shown as locked. */
  isStaff?: boolean;
}) {
  const done = new Set(enrollment?.completedLessonIds ?? []);
  // Lesson numbers across the whole course (1, 2, 3… continuing between sections).
  const numberOf = new Map(sections.flatMap((s) => s.lessons).map((l, i) => [l.id, i + 1]));
  return (
    <nav aria-label="Course content" className="space-y-6">
      {sections.map((section, sectionIndex) => {
        const sectionDone = section.lessons.filter((l) => done.has(l.id)).length;
        return (
          <div key={section.id}>
            <div className="mb-2 flex items-baseline justify-between gap-3 px-3">
              <h3 className="text-[13px] font-bold tracking-wide text-ink uppercase">
                {sectionIndex + 1} · {section.title}
              </h3>
              <span className="shrink-0 text-xs text-muted tabular-nums">
                {enrollment
                  ? `${sectionDone}/${section.lessons.length}`
                  : formatDuration(section.durationSec)}
              </span>
            </div>
            <ul className="space-y-0.5">
              {section.lessons.map((lesson) => {
                const isCurrent = lesson.id === currentLessonId;
                const isDone = done.has(lesson.id);
                const isLocked = !enrollment && !isStaff && !lesson.isPreview;
                const TypeIcon = typeIcon[lesson.type];
                const status = isDone
                  ? 'Completed'
                  : isLocked
                    ? 'Locked'
                    : isCurrent
                      ? 'Current lesson'
                      : 'Not started';
                return (
                  <li key={lesson.id}>
                    <Link
                      to={`/learn/${slug}/${lesson.id}`}
                      onClick={onNavigate}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={cn(
                        'flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors',
                        isCurrent ? 'bg-accent-soft' : 'hover:bg-surface-2',
                      )}
                    >
                      <span className="mt-0.5 shrink-0" aria-hidden>
                        {isDone ? (
                          <CheckCircle2 className="size-[18px] text-success" />
                        ) : isLocked ? (
                          <Lock className="size-[18px] text-muted" />
                        ) : (
                          <Circle
                            className={cn(
                              'size-[18px]',
                              isCurrent ? 'text-accent-text' : 'text-line',
                            )}
                            strokeWidth={2.5}
                          />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="sr-only">{status}: </span>
                        <span
                          className={cn(
                            'block text-sm leading-snug',
                            isCurrent ? 'font-semibold text-ink' : 'text-ink/85',
                          )}
                        >
                          {numberOf.get(lesson.id)}. {lesson.title}
                        </span>
                        <span className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                          <TypeIcon className="size-3.5" aria-hidden />
                          {typeLabel[lesson.type]} · {formatDuration(lesson.durationSec)}
                          {lesson.isPreview && !enrollment && (
                            <span className="ml-1 rounded-full bg-accent-soft px-1.5 py-px font-semibold text-accent-text">
                              Preview
                            </span>
                          )}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
