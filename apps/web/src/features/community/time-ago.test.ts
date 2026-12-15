import { describe, expect, it } from 'vitest';
import { timeAgo } from './time-ago';

describe('timeAgo', () => {
  const now = new Date('2026-12-15T12:00:00Z').getTime();
  const ago = (seconds: number) => new Date(now - seconds * 1000).toISOString();

  it('uses friendly words for recent times', () => {
    expect(timeAgo(ago(10), now)).toBe('just now');
    expect(timeAgo(ago(5 * 60), now)).toBe('5 minutes ago');
    expect(timeAgo(ago(3 * 3600), now)).toBe('3 hours ago');
    expect(timeAgo(ago(86_400), now)).toBe('yesterday');
  });

  it('shows a date after a week', () => {
    expect(timeAgo(ago(30 * 86_400), now)).toMatch(/2026/);
  });
});
