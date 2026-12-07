import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createExecutorResponse } from '@/entities/response/api/response-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { CreateResponsePayload } from '@/shared/api/types/requests';

export function useCreateExecutorResponse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      requestId,
      payload,
    }: {
      requestId: number;
      payload: CreateResponsePayload;
    }) => createExecutorResponse(requestId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.executorRequestsRoot });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myRequestsRoot });
    },
  });
}
