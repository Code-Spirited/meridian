import { useState } from 'react';

const weekLabel = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const fmt = (iso: string) => weekLabel.format(new Date(`${iso}T00:00:00Z`));

/**
 * Enrollments per week as thin columns (one series, so no legend). Only the highest week and
 * the latest week carry a number; every other value is in the tooltip and the table view.
 */
export function WeeklyColumns({ weeks }: { weeks: { weekStart: string; count: number }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...weeks.map((w) => w.count));
  const maxIndex = weeks.findIndex((w) => w.count === max);
  const lastIndex = weeks.length - 1;
  const PLOT_H = 140;

  return (
    <figure>
      <div className="relative" style={{ height: PLOT_H + 24 }}>
        {/* The one baseline: a recessive hairline. */}
        <div
          className="absolute inset-x-0 border-t border-line"
          style={{ top: PLOT_H }}
          aria-hidden
        />
        <ol
          className="absolute inset-x-0 top-0 flex items-end justify-between"
          style={{ height: PLOT_H }}
        >
          {weeks.map((w, i) => {
            const h = w.count === 0 ? 0 : Math.max(3, (w.count / max) * (PLOT_H - 22));
            const labeled = w.count > 0 && (i === maxIndex || i === lastIndex);
            return (
              <li
                key={w.weekStart}
                tabIndex={0}
                aria-label={`Week of ${fmt(w.weekStart)}: ${w.count} ${w.count === 1 ? 'enrollment' : 'enrollments'}`}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="group relative flex h-full flex-1 flex-col items-center justify-end outline-none"
              >
                {labeled && (
                  <span className="mb-1 text-xs font-semibold text-ink tabular-nums" aria-hidden>
                    {w.count}
                  </span>
                )}
                <span
                  aria-hidden
                  className="w-full max-w-6 rounded-t bg-chart transition-opacity group-hover:opacity-80 group-focus-visible:ring-2 group-focus-visible:ring-ink"
                  style={{ height: h }}
                />
                {active === i && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute bottom-full z-10 mb-2 rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-bg shadow-float"
                  >
                    Week of {fmt(w.weekStart)}: <strong>{w.count}</strong>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        <div
          className="absolute inset-x-0 flex justify-between text-xs text-muted"
          style={{ top: PLOT_H + 6 }}
          aria-hidden
        >
          <span>{fmt(weeks[0]!.weekStart)}</span>
          <span>This week</span>
        </div>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted hover:text-ink">Show as table</summary>
        <table className="mt-3 w-full text-left">
          <thead>
            <tr className="text-xs text-muted">
              <th className="py-1 font-semibold">Week of</th>
              <th className="py-1 text-right font-semibold">Enrollments</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.weekStart} className="border-t border-line">
                <td className="py-1.5 text-ink">{fmt(w.weekStart)}</td>
                <td className="py-1.5 text-right text-ink tabular-nums">{w.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
