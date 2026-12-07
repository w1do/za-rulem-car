import type { MyRequest } from '@/shared/api/types/requests';

const pendingPaymentStatuses = ['pending', 'unpaid', 'failed'];

export function needsUrgencyPayment(request: MyRequest): boolean {
  if (request.urgency_price_minor === undefined || request.urgency_price_minor <= 0) {
    return false;
  }
  if (request.payment_status === 'paid') {
    return false;
  }
  return (
    request.status === 'pending_payment' ||
    (request.payment_status !== undefined && pendingPaymentStatuses.includes(request.payment_status))
  );
}
