import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { APP_NAME } from '@meridian/shared';
import { CategoryCards } from '../features/catalog/CategoryCards';
import { HomeSearch } from '../features/catalog/HomeSearch';
import { NewCourses } from '../features/catalog/NewCourses';
import { useCourses } from '../features/catalog/catalog.api';
import { usePageTitle } from '../lib/usePageTitle';

/** The public home page: the promise, a search box, categories and new courses. */
export function HomePage() {
  usePageTitle();
  const { data } = useCourses({ sort: 'newest' });
  const freeCount = data?.items.filter((c) => c.priceCents === 0).length ?? 0;

  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-accent/20 blur-3xl dark:bg-accent/10"
        />
        <div className="relative mx-auto flex max-w-3xl flex-col items-center px-5 pt-20 pb-20 text-center sm:pt-28">
          {freeCount > 0 && (
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-muted shadow-card">
              <span className="size-1.5 rounded-full bg-ember" aria-hidden />
              {freeCount} free starter {freeCount === 1 ? 'course' : 'courses'} to begin with
            </p>
          )}
          <h1 className="text-[40px] leading-[1.08] font-bold tracking-[-0.03em] text-balance text-ink sm:text-[56px]">
            Learn deeply. <span className="text-accent-text">Progress steadily.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-pretty text-muted">
            {APP_NAME} is a calm place to learn practical skills: carefully reviewed courses, short
            lessons, and quizzes that explain every answer.
          </p>
          <div className="mt-10 flex w-full justify-center">
            <HomeSearch />
          </div>
        </div>
      </section>

      <section aria-labelledby="categories-title" className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
        <h2 id="categories-title" className="mb-6 text-2xl font-bold tracking-tight text-ink">
          Browse by category
        </h2>
        <CategoryCards />
      </section>

      <section aria-labelledby="new-title" className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 id="new-title" className="text-2xl font-bold tracking-tight text-ink">
            New on {APP_NAME}
          </h2>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-text hover:underline"
          >
            See all courses <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <NewCourses />
      </section>
    </>
  );
}
