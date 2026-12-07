import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchAdminUsers } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { AdminUsersQuery } from '@/shared/api/types/admin';

export function useAdminUsers(params: AdminUsersQuery) {
  return useQuery({
    queryKey: queryKeys.adminUsers(params),
    queryFn: () => fetchAdminUsers(params),
    staleTime: 15_000,
    placeholderData: keepPreviousData,
  });
}
