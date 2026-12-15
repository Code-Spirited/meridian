import { Heart } from 'lucide-react';
import { Link } from 'react-router';
import { CourseCard, CourseCardSkeleton, CourseGrid } from '../../components/course/CourseCard';
import { buttonStyles } from '../../components/ui/button';
import { useWishlist } from '../../features/community/community.api';
import { cn } from '../../lib/cn';
import { usePageTitle } from '../../lib/usePageTitle';

export function WishlistPage() {
  usePageTitle('Wishlist');
  const { data: courses, isPending } = useWishlist();
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
      <h1 className="text-3xl font-bold tracking-tight text-ink">Wishlist</h1>
      <p className="mt-2 text-muted">Courses you saved for later. Tap the heart to remove one.</p>
      <div className="mt-8">
        {isPending ? (
          <CourseGrid>
            <CourseCardSkeleton />
            <CourseCardSkeleton />
            <CourseCardSkeleton />
          </CourseGrid>
        ) : !courses || courses.length === 0 ? (
          <div className="rounded-card border border-dashed border-line px-6 py-14 text-center">
            <Heart className="mx-auto size-8 text-muted" aria-hidden />
            <p className="mt-3 font-bold text-ink">Nothing saved yet</p>
            <p className="mt-1 text-muted">
              Tap the heart on any course to keep it here for later.
            </p>
            <Link to="/explore" className={cn(buttonStyles('secondary'), 'mt-6')}>
              Explore courses
            </Link>
          </div>
        ) : (
          <CourseGrid>
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} headingLevel={2} />
            ))}
          </CourseGrid>
        )}
      </div>
    </div>
  );
}
