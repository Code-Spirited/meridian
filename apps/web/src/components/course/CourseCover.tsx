import type { CategoryColor } from '@meridian/shared';
import { cn } from '../../lib/cn';
import { categoryStyle, CategoryIcon, iconForCategory } from './category';

/**
 * Generated cover art, used until an instructor uploads a cover image.
 * The pattern (horizon arcs crossed by "meridian" lines) is calculated from the course
 * slug, so each course always gets the same, unique cover, in its category's colors.
 * It is decorative, so it is hidden from screen readers; the course title is shown as text.
 */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function CourseCover({
  slug,
  color,
  imageUrl,
  category,
  centered = false,
  className,
}: {
  slug: string;
  color: CategoryColor;
  imageUrl?: string | null;
  /** The category's slug: picks the subject symbol drawn on the generated cover. */
  category?: string;
  /** Centre the symbol and size it by width: for tall frames (e.g. the "Continue" card). */
  centered?: boolean;
  className?: string;
}) {
  const base = cn(
    'relative overflow-hidden rounded-2xl',
    centered ? 'size-full' : 'aspect-video',
    className,
  );
  if (imageUrl) {
    return (
      <div className={base}>
        <img src={imageUrl} alt="" loading="lazy" className="size-full object-cover" />
      </div>
    );
  }

  // Small variations from the slug, so two courses in one category never look identical.
  const h = hash(slug);
  const pick = (shift: number, range: number) => ((h >>> shift) % range) / range;
  const cx = 230 + pick(0, 1000) * 60;
  const cy = 70 + pick(10, 1000) * 50;
  const tilt = -25 + pick(20, 1000) * 50;
  const iconLeft = pick(5, 1000) > 0.5;

  return (
    <div
      className={cn(base, 'bg-linear-to-br from-(--cat-from) to-(--cat-to)')}
      style={categoryStyle(color)}
      aria-hidden
    >
      {/* Orbit rings and a dotted grid, in the category's colour. */}
      <svg
        viewBox="0 0 320 180"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
      >
        <defs>
          <pattern id={`d-${slug}`} width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1.1" fill="#fff" fillOpacity="0.18" />
          </pattern>
        </defs>
        <rect width="320" height="180" fill={`url(#d-${slug})`} />
        <g
          fill="none"
          stroke="#fff"
          transform={`rotate(${tilt} ${cx} ${cy})`}
          strokeLinecap="round"
        >
          <ellipse cx={cx} cy={cy} rx="120" ry="44" strokeOpacity="0.45" strokeWidth="1.3" />
          <ellipse cx={cx} cy={cy} rx="82" ry="30" strokeOpacity="0.35" strokeWidth="1.3" />
        </g>
        <circle cx={cx + 70} cy={cy - 24} r="7" fill="#ffd27a" />
      </svg>
      {/* The subject symbol on a soft white disc. */}
      <div
        className={cn(
          'absolute top-1/2 grid aspect-square -translate-y-1/2 place-items-center rounded-full bg-white/20 shadow-[0_18px_40px_-14px_rgb(0_0_0/0.35)] ring-1 ring-white/50 backdrop-blur-sm',
          centered
            ? 'left-1/2 w-[min(56%,9rem)] -translate-x-1/2'
            : cn('h-[52%]', iconLeft ? 'left-[14%]' : 'right-[14%]'),
        )}
      >
        <CategoryIcon name={iconForCategory(category)} className="size-1/2 text-white" />
      </div>
    </div>
  );
}
