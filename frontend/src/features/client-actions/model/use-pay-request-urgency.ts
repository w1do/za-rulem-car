import { useMutation } from '@tanstack/react-query';

import { checkoutRequestUrgency } from '@/entities/request/api/request-api';
import type { PaymentRedirect } from '@/shared/api/types/requests';

export function usePayRequestUrgency() {
  return useMutation<PaymentRedirect, Error, number>({
    mutationFn: (requestId: number) => checkoutRequestUrgency(requestId),
    onSuccess: (payment) => {
      window.location.assign(payment.payment_url);
    },
  });
}
