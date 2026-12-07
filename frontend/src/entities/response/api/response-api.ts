import { apiRequest } from '@/shared/api/client';
import type {
  CreateResponsePayload,
  RequestResponseItem,
  RequestResponsesResponse,
} from '@/shared/api/types/requests';
import { apiRoutes } from '@/shared/config/routes';

export function fetchRequestResponses(requestId: number): Promise<RequestResponsesResponse> {
  return apiRequest<RequestResponsesResponse>(apiRoutes.myRequestResponses(requestId));
}

export function acceptRequestResponse(responseId: number): Promise<void> {
  return apiRequest<void>(apiRoutes.acceptResponse(responseId), { method: 'POST' });
}

export function createExecutorResponse(
  requestId: number,
  payload: CreateResponsePayload,
): Promise<RequestResponseItem> {
  return apiRequest<RequestResponseItem>(apiRoutes.executorResponse(requestId), {
    method: 'POST',
    body: payload,
  });
}

export function deleteExecutorResponse(responseId: number): Promise<void> {
  return apiRequest<void>(apiRoutes.executorResponseDelete(responseId), { method: 'DELETE' });
}
