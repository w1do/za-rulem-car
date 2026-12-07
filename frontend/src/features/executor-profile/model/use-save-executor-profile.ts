import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createExecutorProfile, updateExecutorProfile } from '@/entities/executor/api/executor-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { ExecutorProfilePayload } from '@/shared/api/types/executor';

export interface SaveExecutorProfileVariables {
  payload: ExecutorProfilePayload;
  isEditing: boolean;
}

export function useSaveExecutorProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ payload, isEditing }: SaveExecutorProfileVariables) =>
      isEditing ? updateExecutorProfile(payload) : createExecutorProfile(payload),
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.executorProfile, profile);
      void queryClient.invalidateQueries({ queryKey: queryKeys.session });
    },
  });
}
