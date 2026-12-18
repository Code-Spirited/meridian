import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { APP_NAME } from '@meridian/shared';
import { Reveal } from '../components/motion/Reveal';
import { CategoryCards } from '../features/catalog/CategoryCards';
import { NewCourses } from '../features/catalog/NewCourses';
import { useCourses } from '../features/catalog/catalog.api';
import { HomeHero } from '../features/home/HomeHero';
import { HowItWorks } from '../features/home/HowItWorks';
import { usePageTitle } from '../lib/usePageTitle';

/** The public home page: the video hero, categories, how it works, and new courses. */
export function HomePage() {
  usePageTitle();
  const { data } = useCourses({ sort: 'newest' });
  const freeCount = data?.items.filter((c) => c.priceCents === 0).length ?? 0;

  return (
    <>
      <HomeHero freeCount={freeCount} />

      <section aria-labelledby="categories-title" className="mx-auto max-w-6xl px-5 pt-20 sm:px-8">
        <Reveal>
          <h2 id="categories-title" className="mb-6 text-2xl font-bold tracking-tight text-ink">
            Browse by category
          </h2>
        </Reveal>
        <Reveal variant="stagger">
          <CategoryCards />
        </Reveal>
      </section>

      <HowItWorks />

      <section aria-labelledby="new-title" className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <Reveal className="mb-6 flex items-end justify-between gap-4">
          <h2 id="new-title" className="text-2xl font-bold tracking-tight text-ink">
            New on {APP_NAME}
          </h2>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-text hover:underline"
          >
            See all courses <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Reveal>
        <Reveal variant="stagger">
          <NewCourses />
        </Reveal>
      </section>
    </>
  );
}
