import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchNearbyPartners } from '@/entities/catalog/api/catalog-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { NearbyPartnersQuery } from '@/shared/api/types/catalog';

export function useNearbyPartners(params: NearbyPartnersQuery, enabled = true) {
  return useQuery({
    queryKey: queryKeys.nearbyPartners(params),
    queryFn: () => fetchNearbyPartners(params),
    enabled,
    staleTime: 2 * 60_000,
    placeholderData: keepPreviousData,
  });
}
