import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { usePageTitle } from '../../lib/usePageTitle';

export const CONTACT_EMAIL = 'meridian.learning.app@gmail.com';
export const LAST_UPDATED = '19 December 2026';

/** The shared frame of the Privacy Policy and Terms pages: readable width, clear headings. */
export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  usePageTitle(title);
  return (
    <article className="container-wide py-14 sm:py-20">
      <div className="max-w-3xl">
        <p className="eyebrow text-accent-text">Last updated {LAST_UPDATED}</p>
        <h1 className="mt-3 text-[38px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-5xl">
          {title}
        </h1>
        <div className="mt-5 text-lg leading-relaxed text-muted">{intro}</div>
        <div className="legal-body mt-10 space-y-10 text-[16px] leading-relaxed text-ink/90">
          {children}
        </div>
        <p className="mt-14 border-t border-line pt-6 text-sm text-muted">
          Questions? Write to{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-accent-text">
            {CONTACT_EMAIL}
          </a>
          . See also our{' '}
          <Link to="/privacy" className="font-semibold text-accent-text">
            Privacy Policy
          </Link>{' '}
          and{' '}
          <Link to="/terms" className="font-semibold text-accent-text">
            Terms of Service
          </Link>
          .
        </p>
      </div>
    </article>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-semibold tracking-tight text-ink">{title}</h2>
      <div className="mt-3 space-y-3 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-2">
        {children}
      </div>
    </section>
  );
}
