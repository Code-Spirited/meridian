import { Heart } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { toast } from 'sonner';
import type { CourseSummary } from '@meridian/shared';
import { buttonStyles } from '../../components/ui/button';
import { cn } from '../../lib/cn';
import { useMe } from '../auth/auth.api';
import { useToggleWishlist, useWishlist } from './community.api';

function useSaved(courseId: string) {
  const { data: courses } = useWishlist();
  return Boolean(courses?.some((c) => c.id === courseId));
}

function useToggle(course: CourseSummary) {
  const saved = useSaved(course.id);
  const toggle = useToggleWishlist();
  return {
    saved,
    onClick: () =>
      toggle.mutate(
        { course, saved: !saved },
        {
          onSuccess: () =>
            toast.success(saved ? 'Removed from your wishlist' : 'Saved to your wishlist'),
          onError: () => toast.error('Couldn’t update your wishlist. Try again.'),
        },
      ),
  };
}

/** The round heart on course cards. Shown to signed-in people only (cards stay calm for visitors). */
export function WishlistHeart({
  course,
  className,
}: {
  course: CourseSummary;
  className?: string;
}) {
  const { saved, onClick } = useToggle(course);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={
        saved ? `Remove ${course.title} from wishlist` : `Save ${course.title} to wishlist`
      }
      title={saved ? 'Remove from wishlist' : 'Save to wishlist'}
      className={cn(
        'grid size-10 place-items-center rounded-full bg-surface/90 shadow-card backdrop-blur-sm transition hover:scale-105 active:scale-95',
        className,
      )}
    >
      <Heart
        aria-hidden
        className={cn(
          'size-[18px] transition-colors',
          saved ? 'fill-ember text-ember' : 'text-ink',
        )}
        strokeWidth={2}
      />
    </button>
  );
}

/** The full-width "Save to wishlist" button on the course page. Visitors are sent to sign in. */
export function WishlistToggleButton({ course }: { course: CourseSummary }) {
  const { data: user } = useMe();
  const location = useLocation();
  if (!user) {
    return (
      <Link
        to={`/login?next=${encodeURIComponent(location.pathname)}`}
        className={cn(buttonStyles('ghost', 'md'), 'w-full')}
      >
        <Heart className="size-4" aria-hidden /> Sign in to save for later
      </Link>
    );
  }
  return <SignedInToggle course={course} />;
}

function SignedInToggle({ course }: { course: CourseSummary }) {
  const { saved, onClick } = useToggle(course);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      className={cn(buttonStyles('ghost', 'md'), 'w-full')}
    >
      <Heart aria-hidden className={cn('size-4', saved && 'fill-ember text-ember')} />
      {saved ? 'Saved to wishlist' : 'Save to wishlist'}
    </button>
  );
}
