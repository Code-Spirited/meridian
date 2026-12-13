import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { categoryStyle, CategoryIcon } from '../../components/course/category';
import { useCategories } from './catalog.api';

/** Categories that actually have courses (an empty category would be a dead end). */
export function CategoryCards() {
  const { data: categories } = useCategories();
  const withCourses = categories?.filter((c) => c.courseCount > 0) ?? [];
  if (withCourses.length === 0) return null;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {withCourses.map((category) => (
        <li key={category.id}>
          <Link
            to={`/categories/${category.slug}`}
            style={categoryStyle(category.color)}
            className="group flex items-center gap-4 rounded-card bg-surface p-5 shadow-card transition-shadow hover:shadow-float"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-(--cat-bg) text-(--cat-fg)">
              <CategoryIcon name={category.icon} className="size-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-ink">{category.name}</span>
              <span className="block text-[13px] text-muted">
                {category.courseCount} {category.courseCount === 1 ? 'course' : 'courses'}
              </span>
            </span>
            <ArrowRight
              className="size-4 text-muted transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
