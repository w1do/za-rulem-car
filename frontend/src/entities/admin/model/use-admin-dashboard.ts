import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchAdminDashboard } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { AdminDashboardQuery } from '@/shared/api/types/admin';

export function useAdminDashboard(params: AdminDashboardQuery) {
  return useQuery({
    queryKey: queryKeys.adminDashboard(params),
    queryFn: () => fetchAdminDashboard(params),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}
