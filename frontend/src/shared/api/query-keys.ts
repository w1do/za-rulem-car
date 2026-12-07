import type {
  AdminDashboardQuery,
  AdminRequestsQuery,
  AdminUsersQuery,
} from '@/shared/api/types/admin';
import type { NearbyPartnersQuery, PublicBannersQuery } from '@/shared/api/types/catalog';
import type { ExecutorRequestsQuery } from '@/shared/api/types/requests';

export const queryKeys = {
  session: ['session'] as const,
  meta: ['public', 'meta'] as const,
  publicRequestsRoot: ['public', 'requests'] as const,
  publicRequests: (params: { bbox: string; service_type?: string; status?: string }) =>
    ['public', 'requests', params] as const,
  nearbyPartnersRoot: ['public', 'partners'] as const,
  nearbyPartners: (params: NearbyPartnersQuery) => ['public', 'partners', params] as const,
  publicBannersRoot: ['public', 'banners'] as const,
  publicBanners: (params: PublicBannersQuery) => ['public', 'banners', params] as const,
  billingPlans: ['billing', 'plans'] as const,
  myRequestsRoot: ['me', 'requests'] as const,
  myRequests: ['me', 'requests'] as const,
  myRequest: (id: number) => ['me', 'requests', id] as const,
  myRequestResponses: (id: number) => ['me', 'requests', id, 'responses'] as const,
  executorProfile: ['executor', 'profile'] as const,
  executorSubscription: ['executor', 'subscription'] as const,
  executorRequestsRoot: ['executor', 'requests'] as const,
  executorRequests: (params: ExecutorRequestsQuery) => ['executor', 'requests', params] as const,
  adminRoot: ['admin'] as const,
  adminDashboardRoot: ['admin', 'dashboard'] as const,
  adminDashboard: (params: AdminDashboardQuery) => ['admin', 'dashboard', params] as const,
  adminRequestsRoot: ['admin', 'requests'] as const,
  adminRequests: (params: AdminRequestsQuery) => ['admin', 'requests', params] as const,
  adminUsersRoot: ['admin', 'users'] as const,
  adminUsers: (params: AdminUsersQuery) => ['admin', 'users', params] as const,
  adminPlans: ['admin', 'plans'] as const,
  adminPartners: ['admin', 'partners'] as const,
  adminBanners: ['admin', 'banners'] as const,
  adminUrgencyRules: ['admin', 'urgency-rules'] as const,
  adminDisputes: ['admin', 'disputes'] as const,
};
