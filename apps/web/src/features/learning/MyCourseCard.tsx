import { CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router';
import type { MyCourse } from '@meridian/shared';
import { categoryStyle } from '../../components/course/category';
import { CourseCover } from '../../components/course/CourseCover';

/** An enrolled course with its progress (reference design 2). The whole card opens the course. */
export function MyCourseCard({ item }: { item: MyCourse }) {
  const { course, enrollment, nextLesson } = item;
  const done = enrollment.percent === 100;
  return (
    <Link
      to={nextLesson ? `/learn/${course.slug}/${nextLesson.id}` : `/learn/${course.slug}`}
      className="group flex flex-col rounded-card bg-surface p-3 shadow-card transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-float"
    >
      <CourseCover
        slug={course.slug}
        color={course.category.color}
        imageUrl={course.coverImageUrl}
      />
      <div
        className="flex flex-1 flex-col px-2 pt-4 pb-2"
        style={categoryStyle(course.category.color)}
      >
        <p className="text-xs font-semibold text-(--cat-fg)">{course.category.name}</p>
        <h3 className="mt-1.5 text-[17px] leading-snug font-bold tracking-tight text-ink">
          {course.title}
        </h3>
        <div className="mt-auto pt-5">
          <div className="flex items-center gap-3">
            <div
              className="h-2 flex-1 rounded-full bg-surface-2"
              role="progressbar"
              aria-label={`${course.title} progress`}
              aria-valuenow={enrollment.percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={done ? 'h-full rounded-full bg-success' : 'h-full rounded-full bg-ember'}
                style={{ width: `${enrollment.percent}%` }}
              />
            </div>
            <span className="text-[13px] font-semibold text-ink tabular-nums">
              {enrollment.percent}%
            </span>
          </div>
          <p className="mt-3 truncate text-[13px] text-muted">
            {done ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-success">
                <CheckCircle2 className="size-4" aria-hidden /> Completed
              </span>
            ) : nextLesson ? (
              <>Next: {nextLesson.title}</>
            ) : null}
          </p>
        </div>
      </div>
    </Link>
  );
}
