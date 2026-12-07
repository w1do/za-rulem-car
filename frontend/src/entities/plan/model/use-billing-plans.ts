import { useQuery } from '@tanstack/react-query';

import { fetchBillingPlans } from '@/entities/plan/api/plan-api';
import { queryKeys } from '@/shared/api/query-keys';

export function useBillingPlans(enabled = true) {
  return useQuery({
    queryKey: queryKeys.billingPlans,
    queryFn: fetchBillingPlans,
    enabled,
    staleTime: 5 * 60_000,
  });
}
