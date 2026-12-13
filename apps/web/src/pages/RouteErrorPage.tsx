import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { buttonStyles } from '../components/ui/button';
import { NotFoundPage } from './NotFoundPage';

/** Shown if a page crashes, instead of a blank white screen. */
export function RouteErrorPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;

  return (
    <section className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-5 text-center">
      <h1 className="text-3xl font-bold tracking-tight text-ink">Something went wrong</h1>
      <p className="mt-4 text-muted">
        This page ran into a problem. Try reloading; if it keeps happening, come back a little
        later.
      </p>
      <div className="mt-8 flex gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={buttonStyles('primary')}
        >
          Reload page
        </button>
        <Link to="/" className={buttonStyles('secondary')}>
          Go home
        </Link>
      </div>
    </section>
  );
}
