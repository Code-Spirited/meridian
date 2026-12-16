import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { GuestOnly, RequireAuth, RequireRole } from '../features/auth/guards';
import { AppLayout } from '../layouts/AppLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { ContentLayout } from '../layouts/ContentLayout';
import { AppRoot } from './AppRoot';
import { PublicLayout } from '../layouts/PublicLayout';
import { HomeDashboardPage } from '../pages/app/HomeDashboardPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { SignupPage } from '../pages/auth/SignupPage';
import { VerifyEmailPage } from '../pages/auth/VerifyEmailPage';
import { CategoryPage } from '../pages/catalog/CategoryPage';
import { CoursePage } from '../pages/catalog/CoursePage';
import { ExplorePage } from '../pages/catalog/ExplorePage';
import { InstructorPage } from '../pages/catalog/InstructorPage';
import { MyLearningPage } from '../pages/learn/MyLearningPage';
import { OrdersPage } from '../pages/admin/OrdersPage';
import { ReviewQueuePage } from '../pages/admin/ReviewQueuePage';
import { PurchasesPage } from '../pages/payments/PurchasesPage';
import { AdminOverviewPage } from '../pages/admin/AdminOverviewPage';
import { CertificateCheckPage } from '../pages/certificates/CertificateCheckPage';
import { MyCertificatesPage } from '../pages/certificates/MyCertificatesPage';
import { CourseAnalyticsPage } from '../pages/studio/CourseAnalyticsPage';
import { NotificationsPage } from '../pages/community/NotificationsPage';
import { WishlistPage } from '../pages/community/WishlistPage';
import { StudioQuestionsPage } from '../pages/studio/StudioQuestionsPage';
import { CourseCurriculumPage } from '../pages/studio/CourseCurriculumPage';
import { CourseDetailsPage } from '../pages/studio/CourseDetailsPage';
import { CoursePublishPage } from '../pages/studio/CoursePublishPage';
import { LessonEditorPage } from '../pages/studio/LessonEditorPage';
import { StudioCourseLayout } from '../pages/studio/StudioCourseLayout';
import { StudioHomePage } from '../pages/studio/StudioHomePage';
import { TeachPage } from '../pages/studio/TeachPage';
import { PlayerPage } from '../pages/learn/PlayerPage';
import { ResumePage } from '../pages/learn/ResumePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { RootRoute } from '../pages/RootRoute';
import { RouteErrorPage } from '../pages/RouteErrorPage';
import { AccountSettingsPage } from '../pages/settings/AccountSettingsPage';
import { ProfileSettingsPage } from '../pages/settings/ProfileSettingsPage';
import { SettingsLayout } from '../pages/settings/SettingsLayout';

const publicPages: RouteObject[] = [{ index: true, element: <RootRoute /> }];
if (import.meta.env.DEV) {
  // "lazy": this page's code is downloaded only when someone opens it (code splitting).
  publicPages.push({
    path: 'design',
    lazy: async () => ({ Component: (await import('../pages/DesignSystemPage')).DesignSystemPage }),
  });
}

/**
 * The route table (ARCHITECTURE.md §6): which address shows which page, inside which frame.
 */
export const router = createBrowserRouter([
  {
    element: <AppRoot />,
    errorElement: <RouteErrorPage />,
    children: [
      // Visitors' frame: top bar + footer
      { element: <PublicLayout />, children: publicPages },

      // Catalog: open to everyone, shown in the sidebar frame when signed in
      {
        element: <ContentLayout />,
        children: [
          { path: 'explore', element: <ExplorePage /> },
          { path: 'categories/:slug', element: <CategoryPage /> },
          { path: 'courses/:slug', element: <CoursePage /> },
          { path: 'instructors/:id', element: <InstructorPage /> },
          { path: 'certificates/:code', element: <CertificateCheckPage /> },
        ],
      },

      // Sign-in pages
      {
        element: <AuthLayout />,
        children: [
          {
            element: <GuestOnly />,
            children: [
              { path: 'login', element: <LoginPage /> },
              { path: 'signup', element: <SignupPage /> },
              { path: 'forgot-password', element: <ForgotPasswordPage /> },
            ],
          },
          // These work whether or not someone is signed in (they arrive from an email).
          { path: 'reset-password', element: <ResetPasswordPage /> },
          { path: 'verify-email', element: <VerifyEmailPage /> },
        ],
      },

      // The course player: its own focused, full-screen layout. Visitors can open free previews.
      { path: 'learn/:slug', element: <ResumePage /> },
      { path: 'learn/:slug/:lessonId', element: <PlayerPage /> },

      // Signed-in frame: sidebar
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: 'home', element: <HomeDashboardPage /> },
              { path: 'learn', element: <MyLearningPage /> },
              { path: 'teach', element: <TeachPage /> },
              { path: 'purchases', element: <PurchasesPage /> },
              { path: 'wishlist', element: <WishlistPage /> },
              { path: 'certificates', element: <MyCertificatesPage /> },
              { path: 'notifications', element: <NotificationsPage /> },
              {
                element: <RequireRole roles={['instructor', 'admin']} />,
                children: [
                  { path: 'studio', element: <StudioHomePage /> },
                  { path: 'studio/questions', element: <StudioQuestionsPage /> },
                  {
                    path: 'studio/courses/:courseId',
                    element: <StudioCourseLayout />,
                    children: [
                      { index: true, element: <Navigate to="details" replace /> },
                      { path: 'details', element: <CourseDetailsPage /> },
                      { path: 'curriculum', element: <CourseCurriculumPage /> },
                      { path: 'analytics', element: <CourseAnalyticsPage /> },
                      { path: 'publish', element: <CoursePublishPage /> },
                    ],
                  },
                  {
                    path: 'studio/courses/:courseId/lessons/:lessonId',
                    element: <LessonEditorPage />,
                  },
                ],
              },
              {
                element: <RequireRole roles={['admin']} />,
                children: [
                  { path: 'admin', element: <AdminOverviewPage /> },
                  { path: 'admin/reviews', element: <ReviewQueuePage /> },
                  { path: 'admin/orders', element: <OrdersPage /> },
                ],
              },
              {
                path: 'settings',
                element: <SettingsLayout />,
                children: [
                  { index: true, element: <Navigate to="profile" replace /> },
                  { path: 'profile', element: <ProfileSettingsPage /> },
                  { path: 'account', element: <AccountSettingsPage /> },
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
