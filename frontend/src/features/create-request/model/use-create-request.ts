import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createPublicRequest } from '@/entities/request/api/request-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { CreateRequestPayload } from '@/shared/api/types/requests';

export function useCreateRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateRequestPayload) => createPublicRequest(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.publicRequestsRoot });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myRequestsRoot });
    },
  });
}
