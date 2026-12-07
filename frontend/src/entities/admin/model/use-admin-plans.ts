import { useQuery } from '@tanstack/react-query';

import { fetchAdminPlans } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useAdminPlans() {
  return useQuery({
    queryKey: queryKeys.adminPlans,
    queryFn: fetchAdminPlans,
    staleTime: 30_000,
  });
}
