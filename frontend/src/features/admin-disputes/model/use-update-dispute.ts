import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateAdminDispute } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { UpdateDisputePayload } from '@/shared/api/types/admin';

export function useUpdateDispute() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ disputeId, payload }: { disputeId: number; payload: UpdateDisputePayload }) =>
      updateAdminDispute(disputeId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminDisputes });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminDashboardRoot });
    },
  });
}
