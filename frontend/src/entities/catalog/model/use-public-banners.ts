import { useQuery } from '@tanstack/react-query';

import { fetchPublicBanners } from '@/entities/catalog/api/catalog-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { PublicBannersQuery } from '@/shared/api/types/catalog';

export function usePublicBanners(params: PublicBannersQuery, enabled = true) {
  return useQuery({
    queryKey: queryKeys.publicBanners(params),
    queryFn: () => fetchPublicBanners(params),
    enabled,
    staleTime: 5 * 60_000,
  });
}
