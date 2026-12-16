import { cn } from '../../lib/cn';

/** A number with a label: the right "chart" when the data is one figure. */
export function StatTile({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn('rounded-card bg-surface p-5 shadow-card', className)}>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1.5 text-[28px] leading-none font-bold tracking-tight text-ink tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
    </div>
  );
}
