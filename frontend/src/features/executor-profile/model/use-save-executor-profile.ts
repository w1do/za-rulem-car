import { useMutation, useQueryClient } from '@tanstack/react-query';

import { saveExecutorProfile } from '@/entities/executor/api/executor-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { ExecutorProfilePayload } from '@/shared/api/types/executor';

export function useSaveExecutorProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ExecutorProfilePayload) => saveExecutorProfile(payload),
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.executorProfile, profile);
      void queryClient.invalidateQueries({ queryKey: queryKeys.session });
    },
  });
}
