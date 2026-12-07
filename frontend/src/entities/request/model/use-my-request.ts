import { useQuery } from '@tanstack/react-query';

import { fetchMyRequest } from '@/entities/request/api/request-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useMyRequest(requestId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.myRequest(requestId),
    queryFn: () => fetchMyRequest(requestId),
    enabled: enabled && Number.isFinite(requestId) && requestId > 0,
    retry: false,
    staleTime: 15_000,
  });
}
