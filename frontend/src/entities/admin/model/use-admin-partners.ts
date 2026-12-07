import { useQuery } from '@tanstack/react-query';

import { fetchAdminPartners } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useAdminPartners() {
  return useQuery({
    queryKey: queryKeys.adminPartners,
    queryFn: fetchAdminPartners,
    staleTime: 30_000,
  });
}
