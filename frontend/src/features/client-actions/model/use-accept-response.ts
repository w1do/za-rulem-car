import { useMutation, useQueryClient } from '@tanstack/react-query';

import { acceptRequestResponse } from '@/entities/response/api/response-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useAcceptResponse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (responseId: number) => acceptRequestResponse(responseId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.myRequestsRoot });
    },
  });
}
