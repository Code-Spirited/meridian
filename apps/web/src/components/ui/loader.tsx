import { cn } from '../../lib/cn';

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent',
        className,
      )}
    />
  );
}

/** Shown for the brief moment while we find out whether someone is signed in. */
export function FullPageLoader() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status">
      <Spinner className="size-6 text-muted" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
