import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  COURSE_LEVELS,
  DURATION_BANDS,
  SORT_OPTIONS,
  type CatalogQuery,
  type CategoryInfo,
  type SortOption,
} from '@meridian/shared';
import { CourseCard, CourseCardSkeleton, CourseGrid } from '../../components/course/CourseCard';
import { Button } from '../../components/ui/button';
import { Dialog } from '../../components/ui/dialog';
import { FormAlert } from '../../components/form/fields';
import { useCategories, useCourses } from '../../features/catalog/catalog.api';
import { parseCatalogParams } from '../../features/catalog/params';
import { cn } from '../../lib/cn';

/**
 * Search, filters, sorting and results. Used by Explore and by each category page.
 * The filters live in the address (?level=beginner&price=free), so results can be
 * bookmarked and shared, and the Back button works as people expect.
 */

const levelLabels = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
} as const;

type FilterKey = 'category' | 'level' | 'price' | 'duration';

function FilterGroup({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: string | undefined;
  options: { value: string; label: string; count?: number }[];
  onChange: (value: string | undefined) => void;
}) {
  const id = useId();
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-semibold tracking-wide text-muted uppercase">
        {legend}
      </legend>
      <div className="space-y-0.5">
        {[{ value: '', label: 'All' }, ...options].map((option) => {
          const checked = (value ?? '') === option.value;
          return (
            <label
              key={option.value || 'all'}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-[15px] transition-colors',
                checked
                  ? 'bg-accent-soft font-semibold text-ink'
                  : 'text-ink/80 hover:bg-surface-2',
              )}
            >
              <span className="flex items-center gap-3">
                <input
                  type="radio"
                  name={`${name}-${id}`}
                  value={option.value}
                  checked={checked}
                  onChange={() => onChange(option.value || undefined)}
                  className="size-4 accent-[var(--accent-text)]"
                />
                {option.label}
              </span>
              {option.count !== undefined && (
                <span className="text-[13px] text-muted tabular-nums">{option.count}</span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function Filters({
  query,
  categories,
  showCategory,
  setFilter,
}: {
  query: CatalogQuery;
  categories: CategoryInfo[];
  showCategory: boolean;
  setFilter: (key: FilterKey, value: string | undefined) => void;
}) {
  return (
    <div className="space-y-7">
      {showCategory && (
        <FilterGroup
          legend="Category"
          name="category"
          value={query.category}
          options={categories
            .filter((c) => c.courseCount > 0)
            .map((c) => ({ value: c.slug, label: c.name }))}
          onChange={(v) => setFilter('category', v)}
        />
      )}
      <FilterGroup
        legend="Level"
        name="level"
        value={query.level}
        options={COURSE_LEVELS.map((l) => ({ value: l, label: levelLabels[l] }))}
        onChange={(v) => setFilter('level', v)}
      />
      <FilterGroup
        legend="Price"
        name="price"
        value={query.price}
        options={[
          { value: 'free', label: 'Free' },
          { value: 'paid', label: 'Paid' },
        ]}
        onChange={(v) => setFilter('price', v)}
      />
      <FilterGroup
        legend="Length"
        name="duration"
        value={query.duration}
        options={Object.entries(DURATION_BANDS).map(([value, band]) => ({
          value,
          label: band.label,
        }))}
        onChange={(v) => setFilter('duration', v)}
      />
    </div>
  );
}

export function CatalogBrowser({ fixedCategory }: { fixedCategory?: string }) {
  const [params, setParams] = useSearchParams();
  const urlQuery = parseCatalogParams(params);
  const query: CatalogQuery = fixedCategory ? { ...urlQuery, category: fixedCategory } : urlQuery;
  const { data, isPending, isError, isPlaceholderData, refetch } = useCourses(query);
  const { data: categories = [] } = useCategories();
  const [filtersOpen, setFiltersOpen] = useState(false);

  // The search box updates the address 350 ms after typing stops ("debouncing"),
  // instead of sending a request for every single key press.
  const [search, setSearch] = useState(urlQuery.q ?? '');
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const liveQ = new URLSearchParams(window.location.search).get('q') ?? '';
      if (liveQ.trim() !== search.trim())
        update({ q: search.trim() || undefined, page: undefined });
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function update(changes: Partial<Record<keyof CatalogQuery, string | number | undefined>>) {
    // Start from the LIVE address in the browser, never from a copy captured in an earlier
    // render: the delayed search update can run after other filters have changed.
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined || value === '') next.delete(key);
      else next.set(key, String(value));
    }
    setParams(next, { replace: 'q' in changes });
  }

  const setFilter = (key: FilterKey, value: string | undefined) =>
    update({ [key]: value, page: undefined });
  const clearAll = () => {
    setSearch('');
    setParams(new URLSearchParams(), { replace: false });
  };

  const active: { key: FilterKey | 'q'; label: string }[] = [];
  if (urlQuery.q) active.push({ key: 'q', label: `“${urlQuery.q}”` });
  if (!fixedCategory && urlQuery.category) {
    active.push({
      key: 'category',
      label: categories.find((c) => c.slug === urlQuery.category)?.name ?? urlQuery.category,
    });
  }
  if (urlQuery.level) active.push({ key: 'level', label: levelLabels[urlQuery.level] });
  if (urlQuery.price)
    active.push({ key: 'price', label: urlQuery.price === 'free' ? 'Free' : 'Paid' });
  if (urlQuery.duration)
    active.push({ key: 'duration', label: DURATION_BANDS[urlQuery.duration].label });

  const sort: SortOption = query.sort ?? (query.q ? 'relevance' : 'newest');
  const sortOptions = (Object.keys(SORT_OPTIONS) as SortOption[]).filter(
    (key) => key !== 'relevance' || query.q,
  );
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const page = query.page ?? 1;

  const filterPanel = (
    <Filters
      query={query}
      categories={categories}
      showCategory={!fixedCategory}
      setFilter={setFilter}
    />
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
      <aside className="hidden lg:block" aria-label="Filters">
        <div className="sticky top-24">{filterPanel}</div>
      </aside>

      <div className="min-w-0">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search courses</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses, topics or skills"
              className="h-12 w-full rounded-full border border-line bg-surface pr-4 pl-11 text-[15px] text-ink shadow-card transition placeholder:text-muted/80 focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
            />
          </label>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              className="h-12 lg:hidden"
              onClick={() => setFiltersOpen(true)}
            >
              <SlidersHorizontal className="size-4" aria-hidden />
              Filters{active.length > 0 && ` (${active.length})`}
            </Button>
            <label className="relative flex-1 sm:flex-none">
              <span className="sr-only">Sort by</span>
              <select
                value={sort}
                onChange={(e) => update({ sort: e.target.value, page: undefined })}
                className="h-12 w-full appearance-none rounded-full border border-line bg-surface pr-10 pl-5 text-[15px] font-medium text-ink shadow-card focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
              >
                {sortOptions.map((key) => (
                  <option key={key} value={key}>
                    {SORT_OPTIONS[key]}
                  </option>
                ))}
              </select>
              <ChevronRight
                className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 rotate-90 text-muted"
                aria-hidden
              />
            </label>
          </div>
        </div>

        <div className="mt-6 flex min-h-8 flex-wrap items-center gap-2">
          <p className="mr-2 text-sm font-medium text-muted" role="status" aria-live="polite">
            {data ? `${data.total} ${data.total === 1 ? 'course' : 'courses'}` : 'Loading courses…'}
          </p>
          {active.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() =>
                filter.key === 'q' ? setSearch('') : setFilter(filter.key, undefined)
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 py-1.5 pr-2.5 pl-3 text-[13px] font-semibold text-ink hover:bg-line"
              aria-label={`Remove filter ${filter.label}`}
            >
              {filter.label}
              <X className="size-3.5 text-muted" aria-hidden />
            </button>
          ))}
          {active.length > 1 && (
            <button
              type="button"
              onClick={clearAll}
              className="text-[13px] font-semibold text-accent-text hover:underline"
            >
              Clear all
            </button>
          )}
        </div>

        <div
          aria-busy={isPlaceholderData}
          className={cn('mt-6 transition-opacity', isPlaceholderData && 'opacity-60')}
        >
          {isError ? (
            <FormAlert>
              We couldn’t load courses.{' '}
              <button type="button" className="underline" onClick={() => refetch()}>
                Try again
              </button>
            </FormAlert>
          ) : isPending ? (
            <CourseGrid>
              {Array.from({ length: 6 }, (_, i) => (
                <CourseCardSkeleton key={i} />
              ))}
            </CourseGrid>
          ) : data.items.length === 0 ? (
            <div className="rounded-card border border-dashed border-line px-6 py-16 text-center">
              <p className="text-lg font-bold text-ink">No courses match</p>
              <p className="mx-auto mt-2 max-w-sm text-muted">
                Try a different search word, or remove a filter to see more courses.
              </p>
              {active.length > 0 && (
                <Button variant="secondary" className="mt-6" onClick={clearAll}>
                  Clear search and filters
                </Button>
              )}
            </div>
          ) : (
            <CourseGrid>
              {data.items.map((course) => (
                <CourseCard key={course.id} course={course} headingLevel={2} />
              ))}
            </CourseGrid>
          )}
        </div>

        {data && totalPages > 1 && (
          <nav aria-label="Pages" className="mt-10 flex items-center justify-between gap-4">
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => update({ page: page - 1 })}
            >
              <ChevronLeft className="size-4" aria-hidden /> Previous
            </Button>
            <p className="text-sm text-muted">
              Page {page} of {totalPages}
            </p>
            <Button
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => update({ page: page + 1 })}
            >
              Next <ChevronRight className="size-4" aria-hidden />
            </Button>
          </nav>
        )}
      </div>

      <Dialog open={filtersOpen} onOpenChange={setFiltersOpen} title="Filters">
        <div className="max-h-[60dvh] overflow-y-auto pr-1">{filterPanel}</div>
        <div className="mt-6 flex gap-3">
          {active.length > 0 && (
            <Button variant="secondary" className="flex-1" onClick={clearAll}>
              Clear all
            </Button>
          )}
          <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
            Show {data?.total ?? ''} {data?.total === 1 ? 'course' : 'courses'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
