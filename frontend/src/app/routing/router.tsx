import { Suspense, lazy, type ReactNode } from 'react';
import { Navigate, RouterProvider, createBrowserRouter } from 'react-router-dom';

import { PublicLayout } from '@/app/layouts/public-layout';
import { RequireAdmin, RequireAuth } from '@/app/routing/route-guards';
import { NotFoundPage } from '@/pages/not-found/ui/not-found-page';
import { FullPageSpinner } from '@/shared/ui/spinner';
import { AdminShell } from '@/widgets/admin-shell/ui/admin-shell';
import { CabinetShell } from '@/widgets/cabinet-shell/ui/cabinet-shell';

const HomePage = lazy(() =>
  import('@/pages/home/ui/home-page').then((module) => ({ default: module.HomePage })),
);
const AuthLoginPage = lazy(() =>
  import('@/pages/auth-login/ui/auth-login-page').then((module) => ({
    default: module.AuthLoginPage,
  })),
);
const AuthCallbackPage = lazy(() =>
  import('@/pages/auth-callback/ui/auth-callback-page').then((module) => ({
    default: module.AuthCallbackPage,
  })),
);
const ClientRequestsPage = lazy(() =>
  import('@/pages/client-requests/ui/client-requests-page').then((module) => ({
    default: module.ClientRequestsPage,
  })),
);
const ClientRequestDetailPage = lazy(() =>
  import('@/pages/client-request-detail/ui/client-request-detail-page').then((module) => ({
    default: module.ClientRequestDetailPage,
  })),
);
const ExecutorFeedPage = lazy(() =>
  import('@/pages/executor-feed/ui/executor-feed-page').then((module) => ({
    default: module.ExecutorFeedPage,
  })),
);
const ExecutorProfilePage = lazy(() =>
  import('@/pages/executor-profile/ui/executor-profile-page').then((module) => ({
    default: module.ExecutorProfilePage,
  })),
);
const ExecutorSubscriptionPage = lazy(() =>
  import('@/pages/executor-subscription/ui/executor-subscription-page').then((module) => ({
    default: module.ExecutorSubscriptionPage,
  })),
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin-dashboard/ui/admin-dashboard-page').then((module) => ({
    default: module.AdminDashboardPage,
  })),
);
const AdminRequestsPage = lazy(() =>
  import('@/pages/admin-requests/ui/admin-requests-page').then((module) => ({
    default: module.AdminRequestsPage,
  })),
);
const AdminUsersPage = lazy(() =>
  import('@/pages/admin-users/ui/admin-users-page').then((module) => ({
    default: module.AdminUsersPage,
  })),
);
const AdminPlansPage = lazy(() =>
  import('@/pages/admin-plans/ui/admin-plans-page').then((module) => ({
    default: module.AdminPlansPage,
  })),
);
const AdminUrgencyRulesPage = lazy(() =>
  import('@/pages/admin-urgency-rules/ui/admin-urgency-rules-page').then((module) => ({
    default: module.AdminUrgencyRulesPage,
  })),
);
const AdminPartnersPage = lazy(() =>
  import('@/pages/admin-partners/ui/admin-partners-page').then((module) => ({
    default: module.AdminPartnersPage,
  })),
);
const AdminBannersPage = lazy(() =>
  import('@/pages/admin-banners/ui/admin-banners-page').then((module) => ({
    default: module.AdminBannersPage,
  })),
);
const AdminDisputesPage = lazy(() =>
  import('@/pages/admin-disputes/ui/admin-disputes-page').then((module) => ({
    default: module.AdminDisputesPage,
  })),
);

function withSuspense(element: ReactNode) {
  return (
    <Suspense
      fallback={
        <div className="container py-16">
          <FullPageSpinner />
        </div>
      }
    >
      {element}
    </Suspense>
  );
}

const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: withSuspense(<HomePage />) },
      { path: '/auth', element: withSuspense(<AuthLoginPage />) },
      { path: '/auth/callback', element: withSuspense(<AuthCallbackPage />) },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        path: '/client',
        element: <CabinetShell />,
        children: [
          { index: true, element: <Navigate to="/client/requests" replace /> },
          { path: 'requests', element: withSuspense(<ClientRequestsPage />) },
          { path: 'requests/:id', element: withSuspense(<ClientRequestDetailPage />) },
        ],
      },
      {
        path: '/executor',
        element: <CabinetShell />,
        children: [
          { index: true, element: <Navigate to="/executor/requests" replace /> },
          { path: 'requests', element: withSuspense(<ExecutorFeedPage />) },
          { path: 'profile', element: withSuspense(<ExecutorProfilePage />) },
          { path: 'subscription', element: withSuspense(<ExecutorSubscriptionPage />) },
        ],
      },
      {
        element: <RequireAdmin />,
        children: [
          {
            path: '/admin',
            element: <AdminShell />,
            children: [
              { index: true, element: withSuspense(<AdminDashboardPage />) },
              { path: 'requests', element: withSuspense(<AdminRequestsPage />) },
              { path: 'users', element: withSuspense(<AdminUsersPage />) },
              { path: 'plans', element: withSuspense(<AdminPlansPage />) },
              { path: 'urgency-rules', element: withSuspense(<AdminUrgencyRulesPage />) },
              { path: 'partners', element: withSuspense(<AdminPartnersPage />) },
              { path: 'banners', element: withSuspense(<AdminBannersPage />) },
              { path: 'disputes', element: withSuspense(<AdminDisputesPage />) },
            ],
          },
        ],
      },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
