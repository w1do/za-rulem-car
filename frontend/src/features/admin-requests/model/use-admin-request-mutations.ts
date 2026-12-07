import { useMutation, useQueryClient } from '@tanstack/react-query';

import { moderateAdminRequest, updateAdminRequest } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { ModerateRequestPayload } from '@/shared/api/types/admin';

function useInvalidateAdminRequests() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminRequestsRoot });
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminDashboardRoot });
    void queryClient.invalidateQueries({ queryKey: queryKeys.publicRequestsRoot });
  };
}

export function useModerateRequest() {
  const invalidate = useInvalidateAdminRequests();

  return useMutation({
    mutationFn: ({
      requestId,
      payload,
    }: {
      requestId: number;
      payload: ModerateRequestPayload;
    }) => moderateAdminRequest(requestId, payload),
    onSuccess: invalidate,
  });
}

export function useUpdateRequestStatus() {
  const invalidate = useInvalidateAdminRequests();

  return useMutation({
    mutationFn: ({ requestId, status }: { requestId: number; status: string }) =>
      updateAdminRequest(requestId, { status }),
    onSuccess: invalidate,
  });
}
