import { useMutation, useQueryClient } from '@tanstack/react-query';

import { submitExecutorVerification } from '@/entities/executor/api/executor-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { ExecutorVerificationPayload } from '@/shared/api/types/executor';

export function useSubmitExecutorVerification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ExecutorVerificationPayload) => submitExecutorVerification(payload),
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.executorProfile, profile);
      void queryClient.invalidateQueries({ queryKey: queryKeys.session });
    },
  });
}
