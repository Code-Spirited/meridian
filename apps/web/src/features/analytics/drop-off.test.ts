import { describe, expect, it } from 'vitest';
import { biggestDrop } from './drop-off';

const row = (percent: number, i: number) => ({
  id: String(i),
  title: `Lesson ${i}`,
  type: 'article' as const,
  sectionTitle: '',
  completed: percent,
  percent,
});

describe('biggestDrop', () => {
  it('finds the largest fall between neighbouring lessons', () => {
    expect(biggestDrop([100, 90, 50, 45].map(row))).toEqual({ index: 2, points: 40 });
  });
  it('ignores small dips (under 10 points)', () => {
    expect(biggestDrop([100, 95, 90].map(row))).toBeNull();
  });
});
