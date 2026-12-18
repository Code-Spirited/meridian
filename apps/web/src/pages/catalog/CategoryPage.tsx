import { ChevronRight } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { categoryStyle, CategoryIcon } from '../../components/course/category';
import { useCategories } from '../../features/catalog/catalog.api';
import { usePageTitle } from '../../lib/usePageTitle';
import { NotFoundPage } from '../NotFoundPage';
import { CatalogBrowser } from './CatalogBrowser';

export function CategoryPage() {
  const { slug = '' } = useParams();
  const { data: categories, isPending } = useCategories();
  const category = categories?.find((c) => c.slug === slug);
  usePageTitle(category?.name ?? 'Category');

  if (!isPending && !category) return <NotFoundPage />;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-muted">
        <Link to="/courses" className="hover:text-ink hover:underline">
          Explore
        </Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <span aria-current="page" className="font-medium text-ink">
          {category?.name ?? '…'}
        </span>
      </nav>
      {category && (
        <header className="mb-8 flex items-start gap-4" style={categoryStyle(category.color)}>
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-(--cat-bg) text-(--cat-fg)">
            <CategoryIcon name={category.icon} className="size-7" />
          </span>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              {category.name}
            </h1>
            <p className="mt-1.5 text-muted">{category.description}</p>
          </div>
        </header>
      )}
      <CatalogBrowser fixedCategory={slug} />
    </div>
  );
}
