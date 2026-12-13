import { APP_NAME } from '@meridian/shared';
import { usePageTitle } from '../lib/usePageTitle';

/**
 * Phase 0 home page: the brand and promise only.
 * The catalog, search and course cards replace the lower part in Phase 2.
 */
export function HomePage() {
  usePageTitle();
  return (
    <section className="relative overflow-hidden">
      {/* Soft warm glow behind the headline: decorative only, hidden from screen readers. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-accent/20 blur-3xl dark:bg-accent/10"
      />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-5 pt-24 pb-28 text-center sm:pt-32 sm:pb-36">
        <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-muted shadow-card">
          <span className="size-1.5 rounded-full bg-ember" aria-hidden />
          The first courses are being prepared
        </p>
        <h1 className="text-[40px] leading-[1.08] font-bold tracking-[-0.03em] text-balance text-ink sm:text-[56px]">
          Learn deeply. <span className="text-accent-text">Progress steadily.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-pretty text-muted">
          {APP_NAME} is a calm place to learn practical skills: carefully reviewed courses, a
          focused lesson player, and progress you can actually see.
        </p>
      </div>
    </section>
  );
}
