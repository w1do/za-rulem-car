import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteExecutorResponse } from '@/entities/response/api/response-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useWithdrawExecutorResponse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (responseId: number) => deleteExecutorResponse(responseId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.executorRequestsRoot });
    },
  });
}
