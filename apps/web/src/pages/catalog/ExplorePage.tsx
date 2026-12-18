import { usePageTitle } from '../../lib/usePageTitle';
import { CatalogBrowser } from './CatalogBrowser';

export function ExplorePage() {
  usePageTitle('Courses');
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
      <header className="mb-8">
        <h1 className="text-[38px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-5xl">
          Courses
        </h1>
        <p className="mt-2 max-w-2xl text-muted">
          Every course is reviewed before it’s published. Start with a free course, or go deeper
          with a paid one: pay once and it’s yours to learn at your own pace.
        </p>
      </header>
      <CatalogBrowser />
    </div>
  );
}
