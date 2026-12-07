import type { AuthUser } from '@/shared/api/types/auth';
import { routes } from '@/shared/config/routes';

export function resolveLandingRoute(user: AuthUser): string {
  if (user.roles.includes('admin')) {
    return routes.adminDashboard;
  }
  if (user.roles.includes('executor')) {
    return routes.executorRequests;
  }
  return routes.clientRequests;
}
