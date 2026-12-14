import { describe, expect, it } from 'vitest';
import { computeStreaks, dayKey, isValidTimeZone, previousDay } from './time-zone.js';

describe('time zones and streaks', () => {
  it('uses the learner’s calendar date', () => {
    const moment = new Date('2026-12-13T20:00:00Z'); // 8 pm in London
    expect(dayKey(moment, 'Europe/London')).toBe('2026-12-13');
    expect(dayKey(moment, 'Asia/Kolkata')).toBe('2026-12-14'); // already 1:30 am next day
  });

  it('knows real time zones', () => {
    expect(isValidTimeZone('Asia/Kolkata')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus')).toBe(false);
  });

  it('steps back across month and year ends', () => {
    expect(previousDay('2026-03-01')).toBe('2026-02-28');
    expect(previousDay('2027-01-01')).toBe('2026-12-31');
  });

  it('counts a streak ending today or yesterday, and remembers the longest', () => {
    const days = [
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-11',
      '2026-12-12',
    ];
    expect(computeStreaks(days, '2026-12-13')).toEqual({ current: 2, longest: 4 });
    expect(computeStreaks(days, '2026-12-12')).toEqual({ current: 2, longest: 4 });
    expect(computeStreaks(days, '2026-12-15')).toEqual({ current: 0, longest: 4 });
    expect(computeStreaks([], '2026-12-13')).toEqual({ current: 0, longest: 0 });
  });
});
