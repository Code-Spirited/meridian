import { APP_NAME } from '@meridian/shared';
import { cn } from '../../lib/cn';

/** The Meridian mark: a horizon arc crossed by a meridian line. */
export function Logo({ className, showName = true }: { className?: string; showName?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="9" className="fill-ink" />
        <path
          d="M8 22a8 8 0 0 1 16 0"
          fill="none"
          stroke="#F5B21B"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path d="M16 7v15" className="stroke-bg" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      {showName && <span className="text-lg font-bold tracking-tight text-ink">{APP_NAME}</span>}
    </span>
  );
}
