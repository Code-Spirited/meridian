import { describe, expect, it } from 'vitest';
import {
  catalogQuerySchema,
  formatDuration,
  formatMoney,
  formatPrice,
  readingTimeSec,
} from './catalog.js';

describe('catalog helpers', () => {
  it('formats durations for people', () => {
    expect(formatDuration(150)).toBe('3 min');
    expect(formatDuration(40)).toBe('40 sec');
    expect(formatDuration(3600)).toBe('1h');
    expect(formatDuration(5100)).toBe('1h 25m');
  });

  it('formats prices, with "Free" for zero', () => {
    expect(formatPrice(0)).toBe('Free');
    expect(formatPrice(2900, 'USD', 'en-US')).toBe('$29');
    expect(formatPrice(2950, 'USD', 'en-US')).toBe('$29.50');
  });

  it('formats money amounts, never as "Free"', () => {
    expect(formatMoney(0, 'INR', 'en-IN')).toBe('₹0');
    expect(formatMoney(49_900, 'INR', 'en-IN')).toBe('₹499');
  });

  it('estimates reading time at about 200 words per minute', () => {
    expect(readingTimeSec('word '.repeat(400))).toBe(120);
    expect(readingTimeSec('short')).toBe(60);
  });

  it('accepts valid Explore parameters and ignores empty ones', () => {
    expect(catalogQuerySchema.parse({ level: 'beginner', q: '', page: '2' })).toEqual({
      level: 'beginner',
      page: 2,
    });
  });

  it('rejects unknown values', () => {
    expect(catalogQuerySchema.safeParse({ level: 'expert' }).success).toBe(false);
    expect(catalogQuerySchema.safeParse({ category: '{"$ne":1}' }).success).toBe(false);
  });
});
