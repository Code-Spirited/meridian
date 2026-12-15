import { Star } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../../lib/cn';

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'] as const;

/** Read-only stars. Partly filled stars show the exact average (e.g. 4.3). */
export function Stars({
  value,
  size = 'sm',
  className,
}: {
  value: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClass = size === 'lg' ? 'size-6' : size === 'md' ? 'size-5' : 'size-4';
  return (
    <span
      role="img"
      aria-label={`${value.toFixed(1)} out of 5 stars`}
      className={cn('inline-flex gap-0.5', className)}
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className={cn('relative', sizeClass)} aria-hidden>
            <Star
              className={cn('absolute inset-0 text-line', sizeClass)}
              fill="currentColor"
              strokeWidth={0}
            />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className={cn('text-accent', sizeClass)} fill="currentColor" strokeWidth={0} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * Choosing a rating. Built from real radio buttons, so it works with the keyboard
 * (arrow keys) and screen readers ("4 stars, Very good, selected") for free.
 */
export function StarInput({
  value,
  onChange,
  name = 'rating',
}: {
  value: number;
  onChange: (value: number) => void;
  name?: string;
}) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset className="flex flex-wrap items-center gap-3">
      <legend className="sr-only">Your rating</legend>
      <div className="flex" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label
            key={n}
            className="cursor-pointer rounded-lg p-1 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-accent/30"
            onMouseEnter={() => setHover(n)}
          >
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="sr-only"
            />
            <span className="sr-only">
              {n} {n === 1 ? 'star' : 'stars'}, {LABELS[n]}
            </span>
            <Star
              aria-hidden
              className={cn('size-8 transition-colors', n <= shown ? 'text-accent' : 'text-line')}
              fill="currentColor"
              strokeWidth={0}
            />
          </label>
        ))}
      </div>
      <span className="min-w-20 text-sm font-semibold text-ink" aria-hidden>
        {LABELS[shown]}
      </span>
    </fieldset>
  );
}
