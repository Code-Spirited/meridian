import { Link } from 'react-router';
import { buttonStyles } from '../components/ui/button';
import { usePageTitle } from '../lib/usePageTitle';

export function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-5 py-28 text-center">
      <p className="text-sm font-semibold tracking-wide text-accent-text">404</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        We couldn’t find that page
      </h1>
      <p className="mt-4 text-muted">The link may be old, or the address may have a typo.</p>
      <Link to="/" className={buttonStyles('primary', 'md') + ' mt-8'}>
        Back to home
      </Link>
    </section>
  );
}
