import { TrendingDown } from 'lucide-react';
import type { CourseAnalytics } from '@meridian/shared';
import { biggestDrop } from './drop-off';

type LessonRow = CourseAnalytics['lessons'][number];

/**
 * Drop-off: of everyone enrolled, how many completed each lesson, in course order.
 * A bar list where every row is already text, so it is its own table view.
 */
export function DropOff({ lessons, enrollments }: { lessons: LessonRow[]; enrollments: number }) {
  const drop = biggestDrop(lessons);
  return (
    <div>
      {drop && (
        <p className="mb-5 flex items-start gap-2 rounded-xl bg-surface-2 px-4 py-3 text-sm text-ink">
          <TrendingDown className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
          <span>
            <strong>Biggest drop:</strong> {drop.points} points between “
            {lessons[drop.index - 1]!.title}” and “{lessons[drop.index]!.title}”. That lesson may be
            worth a look.
          </span>
        </p>
      )}
      <ol className="space-y-3">
        {lessons.map((lesson, i) => (
          <li key={lesson.id}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-ink">
                <span className="text-muted tabular-nums">{i + 1}.</span> {lesson.title}
                {drop?.index === i && (
                  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-ink">
                    <TrendingDown className="size-3" aria-hidden /> Biggest drop
                  </span>
                )}
              </span>
              <span
                className="shrink-0 text-muted tabular-nums"
                title={`${lesson.completed} of ${enrollments} learners`}
              >
                <span className="font-semibold text-ink">{lesson.percent}%</span>
                <span className="sr-only">
                  {' '}
                  ({lesson.completed} of {enrollments} learners)
                </span>
              </span>
            </div>
            <div className="mt-1.5 h-2.5 rounded-full bg-surface-2" aria-hidden>
              <div
                className="h-full rounded-full bg-chart"
                style={{ width: `${lesson.percent}%` }}
              />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
