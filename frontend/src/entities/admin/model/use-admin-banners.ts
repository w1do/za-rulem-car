import { useQuery } from '@tanstack/react-query';

import { fetchAdminBanners } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useAdminBanners() {
  return useQuery({
    queryKey: queryKeys.adminBanners,
    queryFn: fetchAdminBanners,
    staleTime: 30_000,
  });
}
