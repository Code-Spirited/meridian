import { useEffect, useState } from 'react';
import { cn } from '../../lib/cn';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    ? (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
    : true;
}

/**
 * Shows one phrase at a time; the current one slides up and fades away as the next rises in.
 *
 * - No layout shift: all phrases are stacked in the SAME grid cell, so the box is always as
 *   big as the longest phrase, and only the visible one changes.
 * - Screen readers hear `phrases[0]` once (the visual rotation is hidden from them), so the
 *   heading reads as one clear sentence instead of changing under the listener.
 * - With "reduce motion" switched on, the first phrase simply stays put.
 * - It pauses while the browser tab is hidden.
 */
export function RotatingText({
  phrases,
  intervalMs = 3400,
  className,
}: {
  phrases: string[];
  intervalMs?: number;
  className?: string;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion() || phrases.length < 2) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') setIndex((i) => (i + 1) % phrases.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [phrases.length, intervalMs]);

  return (
    <span className={cn('relative inline-grid', className)}>
      <span className="sr-only">{phrases[0]}</span>
      {phrases.map((phrase, i) => (
        <span
          key={phrase}
          aria-hidden
          data-state={
            i === index
              ? 'active'
              : i === (index - 1 + phrases.length) % phrases.length
                ? 'leaving'
                : 'waiting'
          }
          className="rotating-phrase [grid-area:1/1]"
        >
          {phrase}
        </span>
      ))}
    </span>
  );
}
