import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Joins class names, skipping empty ones, and resolves Tailwind conflicts:
 * cn('rounded-2xl p-4', isOn && 'rounded-none') → "p-4 rounded-none".
 *
 * Without the merge step both "rounded-2xl" and "rounded-none" would reach the browser,
 * and whichever comes LATER IN THE STYLESHEET would win, not the one the code asked for.
 * That is how a component's override could silently do nothing.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
