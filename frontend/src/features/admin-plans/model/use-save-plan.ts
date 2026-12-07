import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createAdminPlan, updateAdminPlan } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { AdminPlanPayload } from '@/shared/api/types/admin';

export function useSavePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ planId, payload }: { planId?: number; payload: AdminPlanPayload }) =>
      planId === undefined ? createAdminPlan(payload) : updateAdminPlan(planId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminPlans });
      void queryClient.invalidateQueries({ queryKey: queryKeys.billingPlans });
    },
  });
}
