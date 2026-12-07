import { Navigate, Outlet } from 'react-router-dom';

import { useSession } from '@/entities/session/model/use-session';
import { routes } from '@/shared/config/routes';
import { FullPageSpinner } from '@/shared/ui/spinner';
import { AccessDeniedPage } from '@/pages/access-denied/ui/access-denied-page';

export function RequireAuth() {
  const { isAuthenticated, isLoading } = useSession();
  if (isLoading) {
    return <FullPageSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to={routes.auth} replace />;
  }

  return <Outlet />;
}

export function RequireAdmin() {
  const { isAuthenticated, isAdmin, isLoading } = useSession();

  if (isLoading) {
    return <FullPageSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to={routes.auth} replace />;
  }

  if (!isAdmin) {
    return <AccessDeniedPage />;
  }

  return <Outlet />;
}
