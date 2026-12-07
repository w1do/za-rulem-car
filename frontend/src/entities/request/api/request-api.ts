import { apiRequest } from '@/shared/api/client';
import type {
  CreateDisputePayload,
  CreateRequestPayload,
  ExecutorRequestsQuery,
  ExecutorRequestsResponse,
  MyRequest,
  MyRequestsResponse,
  PaymentRedirect,
  PublicRequestItem,
  PublicRequestsQuery,
  PublicRequestsResponse,
} from '@/shared/api/types/requests';
import { apiRoutes } from '@/shared/config/routes';

export function fetchPublicRequests(query: PublicRequestsQuery): Promise<PublicRequestsResponse> {
  return apiRequest<PublicRequestsResponse>(apiRoutes.publicRequests, {
    query: {
      bbox: query.bbox,
      service_type: query.service_type,
      status: query.status,
    },
  });
}

export function createPublicRequest(payload: CreateRequestPayload): Promise<PublicRequestItem> {
  return apiRequest<PublicRequestItem>(apiRoutes.publicRequests, {
    method: 'POST',
    body: payload,
  });
}

export function fetchMyRequests(): Promise<MyRequestsResponse> {
  return apiRequest<MyRequestsResponse>(apiRoutes.myRequests);
}

export function fetchMyRequest(requestId: number): Promise<MyRequest> {
  return apiRequest<MyRequest>(apiRoutes.myRequest(requestId));
}

export function cancelMyRequest(requestId: number): Promise<void> {
  return apiRequest<void>(apiRoutes.myRequestCancel(requestId), { method: 'POST' });
}

export function checkoutRequestUrgency(requestId: number): Promise<PaymentRedirect> {
  return apiRequest<PaymentRedirect>(apiRoutes.myRequestUrgencyCheckout(requestId), {
    method: 'POST',
  });
}

export function createRequestDispute(
  requestId: number,
  payload: CreateDisputePayload,
): Promise<void> {
  return apiRequest<void>(apiRoutes.myRequestDisputes(requestId), {
    method: 'POST',
    body: payload,
  });
}

export function fetchExecutorRequests(
  query: ExecutorRequestsQuery,
): Promise<ExecutorRequestsResponse> {
  return apiRequest<ExecutorRequestsResponse>(apiRoutes.executorRequests, {
    query: { bbox: query.bbox, service_type: query.service_type },
  });
}
