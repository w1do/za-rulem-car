import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchAdminRequests } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { AdminRequestsQuery } from '@/shared/api/types/admin';

export function useAdminRequests(params: AdminRequestsQuery) {
  return useQuery({
    queryKey: queryKeys.adminRequests(params),
    queryFn: () => fetchAdminRequests(params),
    staleTime: 15_000,
    placeholderData: keepPreviousData,
  });
}
