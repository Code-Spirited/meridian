import type { CourseStatus } from '@meridian/shared';
import { cn } from '../../lib/cn';

const styles: Record<CourseStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-surface-2 text-muted' },
  in_review: { label: 'In review', className: 'bg-accent-soft text-accent-text' },
  published: { label: 'Published', className: 'bg-success-soft text-success' },
  rejected: { label: 'Changes requested', className: 'bg-danger-soft text-danger' },
  archived: { label: 'Archived', className: 'bg-surface-2 text-muted' },
};

/** A course's stage in the publishing workflow, as a small labeled pill. */
export function StatusBadge({ status, className }: { status: CourseStatus; className?: string }) {
  const style = styles[status];
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold',
        style.className,
        className,
      )}
    >
      {style.label}
    </span>
  );
}
