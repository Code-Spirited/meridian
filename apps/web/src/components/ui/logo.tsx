import { useId } from 'react';
import { APP_NAME } from '@meridian/shared';
import { cn } from '../../lib/cn';

/**
 * The Meridian mark: an open book with a sun rising above it, joined by a golden line down
 * the book's spine (the "meridian", the line the sun crosses at its highest point).
 * Its meaning: knowledge dawning. public/favicon.svg is the very same drawing.
 */
export function LogoMark({ className }: { className?: string }) {
  // Unique ids: several logos on one page must not share gradient names.
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 64" className={cn('size-8 shrink-0', className)} aria-hidden>
      <defs>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4F46E5" />
          <stop offset="1" stopColor="#1E1B4B" />
        </linearGradient>
        <radialGradient id={`${id}s`} cx="0.5" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#FFD873" />
          <stop offset="1" stopColor="#FFA800" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${id}t)`} />
      <circle cx="32" cy="19.5" r="7.5" fill={`url(#${id}s)`} />
      <path d="M30.5 48.5C25 44.6 18 43.2 10.5 44V30.5C18 29.4 25 31 30.5 35z" fill="#fff" />
      <path
        d="M33.5 48.5C39 44.6 46 43.2 53.5 44V30.5C46 29.4 39 31 33.5 35z"
        fill="#fff"
        fillOpacity=".8"
      />
      <path d="M32 30.5V49" stroke={`url(#${id}s)`} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** The mark with the name beside it, set in the display serif. */
export function Logo({
  className,
  showName = true,
  nameClassName,
}: {
  className?: string;
  showName?: boolean;
  nameClassName?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      {showName && (
        <span
          className={cn(
            'font-display text-[21px] font-semibold tracking-[-0.01em] text-ink',
            nameClassName,
          )}
        >
          {APP_NAME}
        </span>
      )}
    </span>
  );
}
