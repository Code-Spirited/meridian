import type { CategoryColor } from '@meridian/shared';
import { cn } from '../../lib/cn';
import { categoryStyle } from './category';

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
  className,
}: {
  slug: string;
  color: CategoryColor;
  imageUrl?: string | null;
  className?: string;
}) {
  const base = cn('relative aspect-video overflow-hidden rounded-2xl', className);
  if (imageUrl) {
    return (
      <div className={base}>
        <img src={imageUrl} alt="" loading="lazy" className="size-full object-cover" />
      </div>
    );
  }

  const h = hash(slug);
  const pick = (shift: number, range: number) => ((h >>> shift) % range) / range;
  const cx = 60 + pick(0, 1000) * 200; // horizon centre
  const cy = 150 + pick(10, 1000) * 50;
  const rings = 4 + (h % 3);
  const tilt = -20 + pick(20, 1000) * 40;
  const dot = { x: 40 + pick(5, 1000) * 240, y: 30 + pick(15, 1000) * 60 };

  return (
    <div className={base} style={categoryStyle(color)} aria-hidden>
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="size-full">
        <defs>
          <linearGradient id={`g-${slug}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--cat-bg)" />
            <stop offset="1" stopColor="var(--cat-fg)" stopOpacity="0.28" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill={`url(#g-${slug})`} />
        <g fill="none" stroke="var(--cat-fg)" strokeLinecap="round">
          {Array.from({ length: rings }, (_, i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={34 + i * 26}
              strokeWidth={1.4}
              strokeOpacity={0.5 - i * 0.07}
            />
          ))}
          <g transform={`rotate(${tilt} ${cx} ${cy})`} strokeOpacity={0.35} strokeWidth={1.2}>
            <line x1={cx} y1={-60} x2={cx} y2={260} />
            <line x1={cx - 160} y1={cy} x2={cx + 160} y2={cy} />
          </g>
        </g>
        <circle cx={dot.x} cy={dot.y} r={9} fill="var(--accent)" fillOpacity={0.9} />
      </svg>
    </div>
  );
}
