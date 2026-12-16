import { ArrowRight, Bookmark, Check } from 'lucide-react';
import { Button } from '../components/ui/button';
import { usePageTitle } from '../lib/usePageTitle';
import { ThemeToggle } from '../features/theme/ThemeToggle';

/**
 * A living reference of the design system: every token and building block on one page.
 * DEVELOPMENT ONLY — the route is not included in production builds.
 * Switch the theme to check that everything looks right in both modes.
 */
const colorTokens = [
  ['bg', 'Page background'],
  ['surface', 'Cards, panels'],
  ['surface-2', 'Hover, subtle fills'],
  ['ink', 'Main text'],
  ['muted', 'Secondary text'],
  ['line', 'Borders'],
  ['accent', 'Main action (saffron)'],
  ['accent-text', 'Links, accent text'],
  ['accent-soft', 'Tinted backgrounds'],
  ['ember', 'Progress, highlights'],
  ['success', 'Success'],
  ['danger', 'Errors'],
] as const;

const typeScale = [
  ['Page title', 'text-[40px] font-bold tracking-[-0.03em] leading-tight'],
  ['Section heading', 'text-2xl font-bold tracking-tight'],
  ['Card title', 'text-lg font-semibold'],
  ['Reading text — comfortable for long lessons', 'text-[17px] leading-[1.7]'],
  ['Interface text', 'text-[15px]'],
  ['Small detail · 12 lessons · 3h 20m', 'text-[13px] font-medium text-muted'],
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="text-xl font-bold tracking-tight text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function DesignSystemPage() {
  usePageTitle('Design system');
  return (
    <div className="mx-auto max-w-6xl space-y-16 px-5 py-14 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-accent-text">Developer reference</p>
          <h1 className="mt-1 text-4xl font-bold tracking-tight text-ink">Design system</h1>
          <p className="mt-2 max-w-xl text-muted">
            Tokens and building blocks used across Meridian. Visible only during development.
          </p>
        </div>
        <ThemeToggle variant="full" className="border border-line bg-surface" />
      </header>

      <Section title="Color tokens">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {colorTokens.map(([token, use]) => (
            <li key={token} className="overflow-hidden rounded-2xl border border-line bg-surface">
              <div
                className="h-16 border-b border-line"
                style={{ background: `var(--${token})` }}
              />
              <div className="p-3">
                <p className="font-mono text-[13px] font-semibold text-ink">{token}</p>
                <p className="text-[13px] text-muted">{use}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Typography — Plus Jakarta Sans">
        <div className="space-y-4 rounded-card bg-surface p-6 shadow-card sm:p-8">
          {typeScale.map(([sample, cls]) => (
            <p key={sample} className={`${cls} text-ink`}>
              {sample}
            </p>
          ))}
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>
            Continue <ArrowRight className="size-4" aria-hidden />
          </Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Quiet</Button>
          <Button variant="danger">Delete</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
        </div>
      </Section>

      <Section title="Tags, progress and status">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-text">
            Beginner
          </span>
          <span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-muted">
            Free preview
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">
            <Check className="size-3.5" aria-hidden /> Completed
          </span>
        </div>
        <div className="max-w-md space-y-2">
          <div className="flex justify-between text-[13px] font-medium">
            <span className="text-muted">Course progress</span>
            <span className="text-ink">42%</span>
          </div>
          <div
            className="h-2 rounded-full bg-surface-2"
            role="progressbar"
            aria-valuenow={42}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Example progress"
          >
            <div className="h-full w-[42%] rounded-full bg-ember" />
          </div>
        </div>
      </Section>

      <Section title="Surfaces">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-card bg-surface p-6 shadow-card">
            <p className="text-[13px] font-medium text-muted">Card</p>
            <p className="mt-2 text-lg font-semibold text-ink">White on warm paper</p>
            <p className="mt-1 text-sm text-muted">20px corners and a soft, wide shadow.</p>
          </div>
          <div className="rounded-card bg-linear-to-br from-feature-from to-feature-to p-6 text-white shadow-float">
            <p className="text-[13px] font-medium text-white/70">Feature card</p>
            <p className="mt-2 text-lg font-semibold">The one card that matters most</p>
            <p className="mt-1 text-sm text-white/75">
              Used once per screen, e.g. “Continue learning”.
            </p>
          </div>
          <div className="relative rounded-card bg-surface p-6 shadow-card">
            <button
              type="button"
              aria-label="Example bookmark button"
              className="absolute top-4 right-4 grid size-9 place-items-center rounded-full bg-accent-soft text-accent-text"
            >
              <Bookmark className="size-4" aria-hidden />
            </button>
            <p className="text-[13px] font-medium text-muted">Category bar</p>
            <div className="mt-2 flex gap-3">
              <span className="w-1 rounded-full bg-ember" aria-hidden />
              <p className="text-lg font-semibold text-ink">A colored bar beside the title</p>
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}
