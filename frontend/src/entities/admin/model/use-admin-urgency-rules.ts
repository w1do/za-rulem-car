import { useQuery } from '@tanstack/react-query';

import { fetchAdminUrgencyRules } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useAdminUrgencyRules() {
  return useQuery({
    queryKey: queryKeys.adminUrgencyRules,
    queryFn: fetchAdminUrgencyRules,
    staleTime: 30_000,
  });
}
