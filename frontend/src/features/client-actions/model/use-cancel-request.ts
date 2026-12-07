import { useMutation, useQueryClient } from '@tanstack/react-query';

import { cancelMyRequest } from '@/entities/request/api/request-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useCancelRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (requestId: number) => cancelMyRequest(requestId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.myRequestsRoot });
      void queryClient.invalidateQueries({ queryKey: queryKeys.publicRequestsRoot });
    },
  });
}
