import { usePageTitle } from '../../lib/usePageTitle';
import { CatalogBrowser } from './CatalogBrowser';

export function ExplorePage() {
  usePageTitle('Explore courses');
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Explore courses</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Every course on Meridian is reviewed before it’s published. Find one that fits where you
          are today.
        </p>
      </header>
      <CatalogBrowser />
    </div>
  );
}
