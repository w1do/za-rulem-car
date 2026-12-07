import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createRequestDispute } from '@/entities/request/api/request-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { CreateDisputePayload } from '@/shared/api/types/requests';

export function useCreateRequestDispute() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ requestId, payload }: { requestId: number; payload: CreateDisputePayload }) =>
      createRequestDispute(requestId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.myRequestsRoot });
    },
  });
}
