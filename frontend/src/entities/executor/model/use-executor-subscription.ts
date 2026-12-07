import { useQuery } from '@tanstack/react-query';

import { fetchExecutorSubscription } from '@/entities/executor/api/executor-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useExecutorSubscription(enabled = true) {
  return useQuery({
    queryKey: queryKeys.executorSubscription,
    queryFn: fetchExecutorSubscription,
    enabled,
    retry: false,
    staleTime: 30_000,
  });
}
