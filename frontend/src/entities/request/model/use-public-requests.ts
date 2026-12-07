import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchPublicRequests } from '@/entities/request/api/request-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { PublicRequestsQuery } from '@/shared/api/types/requests';

export function usePublicRequests(params: PublicRequestsQuery, enabled = true) {
  return useQuery({
    queryKey: queryKeys.publicRequests({
      bbox: params.bbox,
      service_type: params.service_type,
      status: params.status,
    }),
    queryFn: () => fetchPublicRequests(params),
    enabled: enabled && params.bbox !== '',
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}
