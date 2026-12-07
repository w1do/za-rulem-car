import { useMutation } from '@tanstack/react-query';

import { checkoutSubscription } from '@/entities/plan/api/plan-api';
import type { SubscriptionCheckoutResponse } from '@/shared/api/types/catalog';

export function useSubscriptionCheckout() {
  return useMutation<SubscriptionCheckoutResponse, Error, string>({
    mutationFn: (planCode: string) => checkoutSubscription({ plan_code: planCode }),
    onSuccess: (payment) => {
      window.location.assign(payment.payment_url);
    },
  });
}
