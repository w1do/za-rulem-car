import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  activateManualSubscription,
  updateAdminUser,
  verifyAdminExecutor,
} from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { ManualSubscriptionPayload, VerifyExecutorPayload } from '@/shared/api/types/admin';
import type { UserRole } from '@/shared/api/types/auth';

function useInvalidateAdminUsers() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminUsersRoot });
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminDashboardRoot });
  };
}

export function useUpdateUserRoles() {
  const invalidate = useInvalidateAdminUsers();

  return useMutation({
    mutationFn: ({ userId, roles }: { userId: number; roles: UserRole[] }) =>
      updateAdminUser(userId, { roles }),
    onSuccess: invalidate,
  });
}

export function useVerifyExecutor() {
  const invalidate = useInvalidateAdminUsers();

  return useMutation({
    mutationFn: ({ userId, payload }: { userId: number; payload: VerifyExecutorPayload }) =>
      verifyAdminExecutor(userId, payload),
    onSuccess: invalidate,
  });
}

export function useManualSubscription() {
  const invalidate = useInvalidateAdminUsers();

  return useMutation({
    mutationFn: (payload: ManualSubscriptionPayload) => activateManualSubscription(payload),
    onSuccess: invalidate,
  });
}
