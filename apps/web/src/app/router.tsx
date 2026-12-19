import type { ComponentType } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { FullPageLoader } from '../components/ui/loader';
import { GuestOnly, RequireAuth, RequireRole } from '../features/auth/guards';
import { AppLayout } from '../layouts/AppLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { ContentLayout } from '../layouts/ContentLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { ExploreRedirect } from '../pages/catalog/ExploreRedirect';
import { NotFoundPage } from '../pages/NotFoundPage';
import { RootRoute } from '../pages/RootRoute';
import { RouteErrorPage } from '../pages/RouteErrorPage';
import { AppRoot } from './AppRoot';

/**
 * Code splitting: each page's code is downloaded only when someone opens it. A learner never
 * downloads the Studio or Admin pages; a visitor never downloads the lesson player.
 * The frames (layouts), guards and error pages stay in the main file: everyone needs them.
 *
 * `page(() => import('…'), 'Name')` tells the router where a page lives; Vite turns each
 * `import()` into its own small file.
 */
function page<M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M) {
  return async () => ({ Component: (await load())[name] as ComponentType });
}

const publicPages: RouteObject[] = [
  { index: true, element: <RootRoute /> },
  { path: 'privacy', lazy: page(() => import('../pages/legal/PrivacyPage'), 'PrivacyPage') },
  { path: 'terms', lazy: page(() => import('../pages/legal/TermsPage'), 'TermsPage') },
];

/**
 * The route table (ARCHITECTURE.md §6): which address shows which page, inside which frame.
 */
export const router = createBrowserRouter([
  {
    element: <AppRoot />,
    errorElement: <RouteErrorPage />,
    // Shown only for the very first page load, while that page's code arrives.
    hydrateFallbackElement: <FullPageLoader />,
    children: [
      // Visitors' frame: top bar + footer
      { element: <PublicLayout />, children: publicPages },

      // Catalog: open to everyone, shown in the sidebar frame when signed in
      {
        element: <ContentLayout />,
        children: [
          {
            path: 'courses',
            lazy: page(() => import('../pages/catalog/ExplorePage'), 'ExplorePage'),
          },
          { path: 'explore', element: <ExploreRedirect /> },
          {
            path: 'categories/:slug',
            lazy: page(() => import('../pages/catalog/CategoryPage'), 'CategoryPage'),
          },
          {
            path: 'courses/:slug',
            lazy: page(() => import('../pages/catalog/CoursePage'), 'CoursePage'),
          },
          {
            path: 'instructors/:id',
            lazy: page(() => import('../pages/catalog/InstructorPage'), 'InstructorPage'),
          },
          {
            path: 'certificates/:code',
            lazy: page(
              () => import('../pages/certificates/CertificateCheckPage'),
              'CertificateCheckPage',
            ),
          },
        ],
      },

      // Sign-in pages
      {
        element: <AuthLayout />,
        children: [
          {
            element: <GuestOnly />,
            children: [
              { path: 'login', lazy: page(() => import('../pages/auth/LoginPage'), 'LoginPage') },
              {
                path: 'signup',
                lazy: page(() => import('../pages/auth/SignupPage'), 'SignupPage'),
              },
              {
                path: 'forgot-password',
                lazy: page(() => import('../pages/auth/ForgotPasswordPage'), 'ForgotPasswordPage'),
              },
            ],
          },
          // These work whether or not someone is signed in (they arrive from an email).
          {
            path: 'reset-password',
            lazy: page(() => import('../pages/auth/ResetPasswordPage'), 'ResetPasswordPage'),
          },
          {
            path: 'verify-email',
            lazy: page(() => import('../pages/auth/VerifyEmailPage'), 'VerifyEmailPage'),
          },
        ],
      },

      // The course player: its own focused, full-screen layout. Visitors can open free previews.
      { path: 'learn/:slug', lazy: page(() => import('../pages/learn/ResumePage'), 'ResumePage') },
      {
        path: 'learn/:slug/:lessonId',
        lazy: page(() => import('../pages/learn/PlayerPage'), 'PlayerPage'),
      },

      // Signed-in frame: sidebar
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              {
                path: 'home',
                lazy: page(() => import('../pages/app/HomeDashboardPage'), 'HomeDashboardPage'),
              },
              {
                path: 'learn',
                lazy: page(() => import('../pages/learn/MyLearningPage'), 'MyLearningPage'),
              },
              { path: 'teach', lazy: page(() => import('../pages/studio/TeachPage'), 'TeachPage') },
              {
                path: 'purchases',
                lazy: page(() => import('../pages/payments/PurchasesPage'), 'PurchasesPage'),
              },
              {
                path: 'wishlist',
                lazy: page(() => import('../pages/community/WishlistPage'), 'WishlistPage'),
              },
              {
                path: 'certificates',
                lazy: page(
                  () => import('../pages/certificates/MyCertificatesPage'),
                  'MyCertificatesPage',
                ),
              },
              {
                path: 'notifications',
                lazy: page(
                  () => import('../pages/community/NotificationsPage'),
                  'NotificationsPage',
                ),
              },
              {
                element: <RequireRole roles={['instructor', 'admin']} />,
                children: [
                  {
                    path: 'studio',
                    lazy: page(() => import('../pages/studio/StudioHomePage'), 'StudioHomePage'),
                  },
                  {
                    path: 'studio/questions',
                    lazy: page(
                      () => import('../pages/studio/StudioQuestionsPage'),
                      'StudioQuestionsPage',
                    ),
                  },
                  {
                    path: 'studio/courses/:courseId',
                    lazy: page(
                      () => import('../pages/studio/StudioCourseLayout'),
                      'StudioCourseLayout',
                    ),
                    children: [
                      { index: true, element: <Navigate to="details" replace /> },
                      {
                        path: 'details',
                        lazy: page(
                          () => import('../pages/studio/CourseDetailsPage'),
                          'CourseDetailsPage',
                        ),
                      },
                      {
                        path: 'curriculum',
                        lazy: page(
                          () => import('../pages/studio/CourseCurriculumPage'),
                          'CourseCurriculumPage',
                        ),
                      },
                      {
                        path: 'analytics',
                        lazy: page(
                          () => import('../pages/studio/CourseAnalyticsPage'),
                          'CourseAnalyticsPage',
                        ),
                      },
                      {
                        path: 'publish',
                        lazy: page(
                          () => import('../pages/studio/CoursePublishPage'),
                          'CoursePublishPage',
                        ),
                      },
                    ],
                  },
                  {
                    path: 'studio/courses/:courseId/lessons/:lessonId',
                    lazy: page(
                      () => import('../pages/studio/LessonEditorPage'),
                      'LessonEditorPage',
                    ),
                  },
                ],
              },
              {
                element: <RequireRole roles={['admin']} />,
                children: [
                  {
                    path: 'admin',
                    lazy: page(
                      () => import('../pages/admin/AdminOverviewPage'),
                      'AdminOverviewPage',
                    ),
                  },
                  {
                    path: 'admin/reviews',
                    lazy: page(() => import('../pages/admin/ReviewQueuePage'), 'ReviewQueuePage'),
                  },
                  {
                    path: 'admin/orders',
                    lazy: page(() => import('../pages/admin/OrdersPage'), 'OrdersPage'),
                  },
                ],
              },
              {
                path: 'settings',
                lazy: page(() => import('../pages/settings/SettingsLayout'), 'SettingsLayout'),
                children: [
                  { index: true, element: <Navigate to="profile" replace /> },
                  {
                    path: 'profile',
                    lazy: page(
                      () => import('../pages/settings/ProfileSettingsPage'),
                      'ProfileSettingsPage',
                    ),
                  },
                  {
                    path: 'account',
                    lazy: page(
                      () => import('../pages/settings/AccountSettingsPage'),
                      'AccountSettingsPage',
                    ),
                  },
                ],
              },
            ],
          },
        ],
      },

      { element: <PublicLayout />, children: [{ path: '*', element: <NotFoundPage /> }] },
    ],
  },
]);
