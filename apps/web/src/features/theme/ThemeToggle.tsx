import { Moon, Sun } from 'lucide-react';
import { cn } from '../../lib/cn';
import { useTheme } from './ThemeProvider';

interface ThemeToggleProps {
  /** "icon" for compact bars; "full" adds a text label (used in the sidebar later). */
  variant?: 'icon' | 'full';
  className?: string;
}

/** The one-click light/dark switch (ARCHITECTURE.md §8). */
export function ThemeToggle({ variant = 'icon', className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={variant === 'icon' ? label : undefined}
      title={label}
      className={cn(
        'inline-flex items-center gap-3 rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink',
        variant === 'icon' ? 'size-10 justify-center' : 'h-10 px-3 text-sm font-medium',
        className,
      )}
    >
      <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
      {variant === 'full' && <span>{isDark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
}
