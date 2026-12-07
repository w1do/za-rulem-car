import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createAdminUrgencyRule } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { AdminUrgencyRulePayload } from '@/shared/api/types/admin';

export function useCreateUrgencyRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AdminUrgencyRulePayload) => createAdminUrgencyRule(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminUrgencyRules });
    },
  });
}
