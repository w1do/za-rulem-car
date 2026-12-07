import { useQuery } from '@tanstack/react-query';

import { fetchExecutorProfile } from '@/entities/executor/api/executor-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useExecutorProfile(enabled = true) {
  return useQuery({
    queryKey: queryKeys.executorProfile,
    queryFn: fetchExecutorProfile,
    enabled,
    retry: false,
    staleTime: 30_000,
  });
}
