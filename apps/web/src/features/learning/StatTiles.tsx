import { BookOpenCheck, Clock, Flame, Trophy, type LucideIcon } from 'lucide-react';
import type { LearningStats } from '@meridian/shared';

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** Four honest numbers, all calculated from the learner's real activity. */
export function StatTiles({ stats }: { stats: LearningStats }) {
  const tiles: { icon: LucideIcon; value: string; label: string; hint: string }[] = [
    {
      icon: Flame,
      value: `${stats.streakDays} ${stats.streakDays === 1 ? 'day' : 'days'}`,
      label: 'Learning streak',
      hint: stats.activeToday
        ? 'You learned today'
        : stats.streakDays > 0
          ? 'Learn today to keep it going'
          : `Longest: ${stats.longestStreak}`,
    },
    {
      icon: BookOpenCheck,
      value: String(stats.lessonsCompleted),
      label: 'Lessons completed',
      hint: 'Across all courses',
    },
    {
      icon: Clock,
      value: formatMinutes(stats.minutesLearned),
      label: 'Time learned',
      hint: 'Estimated from lesson lengths',
    },
    {
      icon: Trophy,
      value: String(stats.coursesCompleted),
      label: 'Courses completed',
      hint: `${stats.coursesInProgress} in progress`,
    },
  ];
  return (
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {tiles.map(({ icon: Icon, value, label, hint }) => (
        <li key={label} className="rounded-card bg-surface p-5 shadow-card">
          <Icon className="size-5 text-ember" aria-hidden />
          <p className="mt-4 text-2xl font-bold tracking-tight text-ink tabular-nums">{value}</p>
          <p className="text-sm font-semibold text-ink">{label}</p>
          <p className="mt-0.5 text-xs text-muted">{hint}</p>
        </li>
      ))}
    </ul>
  );
}
