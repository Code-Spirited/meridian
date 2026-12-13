import { CourseCard, CourseCardSkeleton, CourseGrid } from '../../components/course/CourseCard';
import { useCourses } from './catalog.api';

/** The newest published courses (real data, newest first). */
export function NewCourses({ limit = 6 }: { limit?: number }) {
  const { data, isPending } = useCourses({ sort: 'newest' });
  if (isPending) {
    return (
      <CourseGrid>
        {Array.from({ length: Math.min(limit, 3) }, (_, i) => (
          <CourseCardSkeleton key={i} />
        ))}
      </CourseGrid>
    );
  }
  if (!data || data.items.length === 0) return null;
  return (
    <CourseGrid>
      {data.items.slice(0, limit).map((course) => (
        <CourseCard key={course.id} course={course} />
      ))}
    </CourseGrid>
  );
}
