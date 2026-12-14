import type { RequestHandler } from 'express';

/**
 * The website sends the learner's time zone (e.g. "Asia/Kolkata") in an `X-Time-Zone`
 * header, so "today" means the learner's today. Unknown values fall back to UTC.
 */
export function isValidTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export const readTimeZone: RequestHandler = (req, res, next) => {
  const zone = req.get('x-time-zone');
  res.locals.timeZone = zone && zone.length < 64 && isValidTimeZone(zone) ? zone : 'UTC';
  next();
};

/** "2026-12-13": the calendar date of `date` in `timeZone`. */
export function dayKey(date: Date, timeZone: string): string {
  // The en-CA format happens to be YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/** The day before "2026-12-13" → "2026-12-12" (calendar arithmetic, no time zones involved). */
export function previousDay(day: string): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/**
 * Streaks from a list of active days.
 * current: consecutive days ending today, or yesterday (you haven't broken a streak until
 * a whole day passes without learning). longest: the best run ever.
 */
export function computeStreaks(
  days: string[],
  today: string,
): { current: number; longest: number } {
  const set = new Set(days);
  let current = 0;
  let cursor = set.has(today) ? today : previousDay(today);
  while (set.has(cursor)) {
    current += 1;
    cursor = previousDay(cursor);
  }

  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of [...set].sort()) {
    run = prev && previousDay(day) === prev ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = day;
  }
  return { current, longest: Math.max(longest, current) };
}
