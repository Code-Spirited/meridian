import { useParams } from 'react-router';
import { CourseCard, CourseGrid } from '../../components/course/CourseCard';
import { Avatar } from '../../components/ui/avatar';
import { FullPageLoader } from '../../components/ui/loader';
import { useInstructor } from '../../features/catalog/catalog.api';
import { usePageTitle } from '../../lib/usePageTitle';
import { NotFoundPage } from '../NotFoundPage';

export function InstructorPage() {
  const { id = '' } = useParams();
  const { data: instructor, isPending } = useInstructor(id);
  usePageTitle(instructor?.name ?? 'Instructor');

  if (isPending) return <FullPageLoader />;
  if (!instructor) return <NotFoundPage />;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <Avatar
          name={instructor.name}
          imageUrl={instructor.avatarUrl}
          size="lg"
          className="size-20 text-2xl"
        />
        <div>
          <p className="text-sm font-semibold text-accent-text">Instructor</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {instructor.name}
          </h1>
          {instructor.headline && <p className="mt-1 text-lg text-muted">{instructor.headline}</p>}
        </div>
      </header>
      {instructor.bio && (
        <p className="mt-8 max-w-3xl text-[17px] leading-relaxed text-ink/85">{instructor.bio}</p>
      )}

      <section className="mt-12" aria-labelledby="instructor-courses">
        <h2 id="instructor-courses" className="mb-6 text-2xl font-bold tracking-tight text-ink">
          Courses ({instructor.courseCount})
        </h2>
        {instructor.courses.length === 0 ? (
          <p className="text-muted">No published courses yet.</p>
        ) : (
          <CourseGrid>
            {instructor.courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </CourseGrid>
        )}
      </section>
    </div>
  );
}
