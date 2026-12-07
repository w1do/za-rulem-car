import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchExecutorRequests } from '@/entities/request/api/request-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { ExecutorRequestsQuery } from '@/shared/api/types/requests';

export function useExecutorRequests(params: ExecutorRequestsQuery, enabled = true) {
  return useQuery({
    queryKey: queryKeys.executorRequests(params),
    queryFn: () => fetchExecutorRequests(params),
    enabled,
    retry: false,
    staleTime: 20_000,
    placeholderData: keepPreviousData,
  });
}
