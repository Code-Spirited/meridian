import { clsx, type ClassValue } from 'clsx';

/** Joins class names, skipping empty ones: cn('a', isOn && 'b') → "a b" or "a". */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
