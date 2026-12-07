import { apiRequest } from '@/shared/api/client';
import type {
  ExecutorProfile,
  ExecutorProfilePayload,
  ExecutorSubscription,
  ExecutorVerificationPayload,
} from '@/shared/api/types/executor';
import { apiRoutes } from '@/shared/config/routes';

export function fetchExecutorProfile(): Promise<ExecutorProfile> {
  return apiRequest<ExecutorProfile>(apiRoutes.executorProfile);
}

export function createExecutorProfile(payload: ExecutorProfilePayload): Promise<ExecutorProfile> {
  return apiRequest<ExecutorProfile>(apiRoutes.executorProfile, {
    method: 'POST',
    body: payload,
  });
}

export function updateExecutorProfile(payload: ExecutorProfilePayload): Promise<ExecutorProfile> {
  return apiRequest<ExecutorProfile>(apiRoutes.executorProfile, {
    method: 'PATCH',
    body: payload,
  });
}

export function submitExecutorVerification(
  payload: ExecutorVerificationPayload,
): Promise<ExecutorProfile> {
  return apiRequest<ExecutorProfile>(apiRoutes.executorVerification, {
    method: 'POST',
    body: payload,
  });
}

export function fetchExecutorSubscription(): Promise<ExecutorSubscription> {
  return apiRequest<ExecutorSubscription>(apiRoutes.executorSubscription);
}
