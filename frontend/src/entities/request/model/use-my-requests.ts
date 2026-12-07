import { useQuery } from '@tanstack/react-query';

import { fetchMyRequests } from '@/entities/request/api/request-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useMyRequests(enabled = true) {
  return useQuery({
    queryKey: queryKeys.myRequests,
    queryFn: fetchMyRequests,
    enabled,
    staleTime: 15_000,
  });
}
