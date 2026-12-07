import { useQuery } from '@tanstack/react-query';

import { fetchAdminDisputes } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useAdminDisputes() {
  return useQuery({
    queryKey: queryKeys.adminDisputes,
    queryFn: fetchAdminDisputes,
    staleTime: 30_000,
  });
}
