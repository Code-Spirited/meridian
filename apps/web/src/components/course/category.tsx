import {
  Brain,
  Briefcase,
  Code2,
  MessageCircle,
  PenTool,
  Shapes,
  Sprout,
  type LucideIcon,
} from 'lucide-react';
import type { CategoryColor } from '@meridian/shared';
import { cn } from '../../lib/cn';

const icons: Record<string, LucideIcon> = {
  code: Code2,
  'pen-tool': PenTool,
  brain: Brain,
  briefcase: Briefcase,
  'message-circle': MessageCircle,
  sprout: Sprout,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = icons[name] ?? Shapes;
  return <Icon className={className} strokeWidth={1.75} aria-hidden />;
}

/** The category's colors as inline CSS variables, so any child can use them. */
// eslint-disable-next-line react-refresh/only-export-components
export function categoryStyle(color: CategoryColor): React.CSSProperties {
  return {
    ['--cat-fg' as string]: `var(--cat-${color}-fg)`,
    ['--cat-bg' as string]: `var(--cat-${color}-bg)`,
  };
}

export function CategoryTag({
  name,
  color,
  className,
}: {
  name: string;
  color: CategoryColor;
  className?: string;
}) {
  return (
    <span
      style={categoryStyle(color)}
      className={cn(
        'inline-flex items-center rounded-full bg-(--cat-bg) px-2.5 py-1 text-xs font-semibold text-(--cat-fg)',
        className,
      )}
    >
      {name}
    </span>
  );
}
