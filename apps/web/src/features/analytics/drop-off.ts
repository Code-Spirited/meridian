import type { CourseAnalytics } from '@meridian/shared';

type LessonRow = CourseAnalytics['lessons'][number];

/** Where the share of learners falls the most from one lesson to the next (≥ 10 points). */
export function biggestDrop(lessons: LessonRow[]): { index: number; points: number } | null {
  let best: { index: number; points: number } | null = null;
  for (let i = 1; i < lessons.length; i++) {
    const points = lessons[i - 1]!.percent - lessons[i]!.percent;
    if (points >= 10 && (!best || points > best.points)) best = { index: i, points };
  }
  return best;
}
