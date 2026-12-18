import { Award, ListChecks, PlayCircle, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';

/**
 * The illustration at the top of the sign-in panel: Meridian's mark grown into a scene. A sun
 * rising on the horizon, a meridian line through it, and rings of light spreading out (the
 * same arcs as the course covers and certificates). Three real features float on top.
 * Pure SVG and CSS: sharp at any size, nothing to download, decorative for screen readers.
 */
const chips: { icon: LucideIcon; label: string; className: string }[] = [
  { icon: PlayCircle, label: 'Video lessons', className: 'top-[18%] left-[4%]' },
  { icon: ListChecks, label: 'Quizzes that explain', className: 'top-[44%] right-[2%]' },
  { icon: Award, label: 'Certificates', className: 'bottom-[8%] left-[12%]' },
];

export function AuthPanelArt() {
  return (
    <div className="relative aspect-[4/3] w-full" aria-hidden>
      <svg viewBox="0 0 400 300" className="absolute inset-0 size-full" fill="none">
        <defs>
          <radialGradient id="auth-sun" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE29A" />
            <stop offset="55%" stopColor="#F5B21B" />
            <stop offset="100%" stopColor="#E2701A" />
          </radialGradient>
          <radialGradient id="auth-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F5B21B" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#F5B21B" stopOpacity="0" />
          </radialGradient>
          {/* Fixed coordinates: a gradient sized to a zero-width line would draw nothing. */}
          <linearGradient
            id="auth-meridian"
            gradientUnits="userSpaceOnUse"
            x1="200"
            y1="70"
            x2="200"
            y2="290"
          >
            <stop offset="0%" stopColor="#F5B21B" stopOpacity="0.1" />
            <stop offset="55%" stopColor="#F5B21B" stopOpacity="1" />
            <stop offset="100%" stopColor="#F5B21B" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id="auth-reflection" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F5B21B" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#F5B21B" stopOpacity="0" />
          </linearGradient>
          <clipPath id="auth-above-horizon">
            <rect x="0" y="0" width="400" height="230" />
          </clipPath>
        </defs>

        {/* Faint stars */}
        {[
          [52, 40],
          [118, 22],
          [300, 30],
          [352, 70],
          [86, 96],
          [250, 60],
          [330, 130],
          [30, 150],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" fill="white" opacity="0.35" />
        ))}

        <g clipPath="url(#auth-above-horizon)">
          {/* Rings of light spreading from the sun */}
          {[56, 88, 122, 158, 196, 236].map((r, i) => (
            <circle
              key={r}
              cx="200"
              cy="230"
              r={r}
              stroke="white"
              strokeOpacity={0.16 - i * 0.022}
              strokeWidth="1.2"
            />
          ))}
          <circle cx="200" cy="230" r="120" fill="url(#auth-glow)" />
          {/* The rising sun */}
          <circle
            cx="200"
            cy="230"
            r="38"
            fill="url(#auth-sun)"
            className="motion-safe:animate-[auth-sun_6s_ease-in-out_infinite]"
          />
        </g>

        {/* The sun's reflection below the horizon, like a sunrise over still water */}
        <ellipse cx="200" cy="236" rx="70" ry="9" fill="url(#auth-reflection)" />
        {[248, 260, 272].map((y, i) => (
          <line
            key={y}
            x1={200 - (46 - i * 12)}
            y1={y}
            x2={200 + (46 - i * 12)}
            y2={y}
            stroke="#F5B21B"
            strokeOpacity={0.35 - i * 0.1}
            strokeWidth="2"
            strokeLinecap="round"
          />
        ))}

        {/* Horizon and meridian line (the logo's two strokes) */}
        <line
          x1="24"
          y1="230"
          x2="376"
          y2="230"
          stroke="white"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
        <line
          x1="200"
          y1="70"
          x2="200"
          y2="290"
          stroke="url(#auth-meridian)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="200" cy="230" r="3.5" fill="white" />
      </svg>

      {chips.map(({ icon: Icon, label, className }) => (
        <span
          key={label}
          className={cn(
            'absolute inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-[13px] font-medium text-white/90 shadow-[0_8px_24px_rgba(0,0,0,0.25)] backdrop-blur-md',
            className,
          )}
        >
          <Icon className="size-4 text-accent" />
          {label}
        </span>
      ))}
    </div>
  );
}
