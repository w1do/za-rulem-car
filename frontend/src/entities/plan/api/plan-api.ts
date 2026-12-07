import { apiRequest } from '@/shared/api/client';
import type {
  BillingPlansResponse,
  SubscriptionCheckoutPayload,
  SubscriptionCheckoutResponse,
} from '@/shared/api/types/catalog';
import { apiRoutes } from '@/shared/config/routes';

export function fetchBillingPlans(): Promise<BillingPlansResponse> {
  return apiRequest<BillingPlansResponse>(apiRoutes.billingPlans);
}

export function checkoutSubscription(
  payload: SubscriptionCheckoutPayload,
): Promise<SubscriptionCheckoutResponse> {
  return apiRequest<SubscriptionCheckoutResponse>(apiRoutes.billingCheckout, {
    method: 'POST',
    body: payload,
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  });
}
