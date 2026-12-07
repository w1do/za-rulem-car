import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createAdminPlan, updateAdminPlan } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { AdminPlanPayload, AdminPlanUpdate } from '@/shared/api/types/admin';

type SavePlanVariables =
  | { planId: number; payload: AdminPlanUpdate }
  | { planId?: undefined; payload: AdminPlanPayload };

export function useSavePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: SavePlanVariables) =>
      variables.planId === undefined
        ? createAdminPlan(variables.payload)
        : updateAdminPlan(variables.planId, variables.payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminPlans });
      void queryClient.invalidateQueries({ queryKey: queryKeys.billingPlans });
    },
  });
}
