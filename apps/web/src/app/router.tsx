import { createBrowserRouter, type RouteObject } from 'react-router';
import { PublicLayout } from '../layouts/PublicLayout';
import { HomePage } from '../pages/HomePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { RouteErrorPage } from '../pages/RouteErrorPage';

/**
 * The route table: which URL shows which page (ARCHITECTURE.md §6).
 * Pages are added here phase by phase.
 */
const publicPages: RouteObject[] = [{ index: true, element: <HomePage /> }];

if (import.meta.env.DEV) {
  // "lazy" loads the page's code only when someone opens it (code splitting).
  publicPages.push({
    path: 'design',
    lazy: async () => ({ Component: (await import('../pages/DesignSystemPage')).DesignSystemPage }),
  });
}

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    children: [...publicPages, { path: '*', element: <NotFoundPage /> }],
  },
]);
