import type { MyRequest } from '@/shared/api/types/requests';

export function needsUrgencyPayment(request: MyRequest): boolean {
  return request.urgency_amount_minor > 0 && request.payment_status === 'pending';
}
