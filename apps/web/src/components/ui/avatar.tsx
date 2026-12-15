import { cn } from '../../lib/cn';

/** A person's photo, or their initials in a soft circle ("Ana Silva" → "AS"). */
export function Avatar({
  name,
  imageUrl,
  size = 'md',
  className,
}: {
  name: string;
  imageUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClass = cn(
    size === 'sm' && 'size-8 text-xs',
    size === 'md' && 'size-10 text-sm',
    size === 'lg' && 'size-16 text-xl',
  );
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt=""
        className={cn('shrink-0 rounded-full object-cover', sizeClass, className)}
      />
    );
  }
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
  return (
    <span
      aria-hidden
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-full bg-accent-soft font-semibold text-accent-text',
        sizeClass,
        className,
      )}
    >
      {initials || '?'}
    </span>
  );
}
