import { useQuery } from '@tanstack/react-query';

import { fetchRequestResponses } from '@/entities/response/api/response-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useRequestResponses(requestId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.myRequestResponses(requestId),
    queryFn: () => fetchRequestResponses(requestId),
    enabled: enabled && Number.isFinite(requestId),
    staleTime: 10_000,
  });
}
