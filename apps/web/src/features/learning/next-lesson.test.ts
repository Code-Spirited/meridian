import { describe, expect, it } from 'vitest';
import type { EnrollmentInfo, SectionOutline } from '@meridian/shared';
import { resumeLessonId } from './next-lesson';

const lesson = (id: string, isPreview = false) => ({
  id,
  title: id,
  type: 'article' as const,
  durationSec: 60,
  isPreview,
});
const sections: SectionOutline[] = [
  { id: 's1', title: 'One', durationSec: 120, lessons: [lesson('a', true), lesson('b')] },
  { id: 's2', title: 'Two', durationSec: 120, lessons: [lesson('c'), lesson('d')] },
];
const enrolled = (done: string[], last: string | null): EnrollmentInfo => ({
  enrolledAt: '',
  completedLessonIds: done,
  percent: 0,
  lastLessonId: last,
  completedAt: null,
});

describe('where "Continue" goes', () => {
  it('sends visitors to the first free preview', () => {
    expect(resumeLessonId(sections, null)).toBe('a');
  });
  it('returns to an unfinished last lesson', () => {
    expect(resumeLessonId(sections, enrolled(['a'], 'c'))).toBe('c');
  });
  it('moves on after a finished last lesson', () => {
    expect(resumeLessonId(sections, enrolled(['a', 'b'], 'b'))).toBe('c');
  });
  it('wraps around to earlier unfinished lessons', () => {
    expect(resumeLessonId(sections, enrolled(['c', 'd'], 'd'))).toBe('a');
  });
  it('goes to the first lesson when everything is done', () => {
    expect(resumeLessonId(sections, enrolled(['a', 'b', 'c', 'd'], 'd'))).toBe('a');
  });
});
