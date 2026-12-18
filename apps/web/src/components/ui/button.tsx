import { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const variants: Record<ButtonVariant, string> = {
  // The signature gradient (indigo → violet → magenta) with white text: the ONE main action
  // on a screen. On hover the gradient glides sideways, so the button feels alive.
  primary:
    'bg-button-gradient bg-[length:180%_100%] bg-left text-white hover:bg-right shadow-[0_12px_28px_-12px_rgb(124_58_237/0.75)] transition-[background-position,transform,opacity] duration-500',
  secondary: 'bg-surface text-ink border border-line hover:bg-surface-2',
  ghost: 'text-ink hover:bg-surface-2',
  danger: 'bg-danger text-on-danger hover:opacity-90',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-13 px-7 text-base',
};

/**
 * Returns the classes for a button look. Exported separately so links that should
 * LOOK like buttons (e.g. "Explore courses" going to another page) share the exact style.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function buttonStyles(variant: ButtonVariant = 'primary', size: ButtonSize = 'md') {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap',
    'transition-[background-color,background-position,transform,opacity] duration-150 active:scale-[0.98]',
    'disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonStyles(variant, size), className)}
      {...props}
    />
  );
});
