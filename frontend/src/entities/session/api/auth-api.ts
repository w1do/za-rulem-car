import { apiRequest } from '@/shared/api/client';
import type {
  AuthUser,
  ConsumeMagicLinkResponse,
  MagicLinkRequest,
  MagicLinkResponse,
} from '@/shared/api/types/auth';
import { apiRoutes } from '@/shared/config/routes';

export function requestMagicLink(payload: MagicLinkRequest): Promise<MagicLinkResponse> {
  return apiRequest<MagicLinkResponse>(apiRoutes.magicLink, { method: 'POST', body: payload });
}

export function consumeMagicLink(token: string): Promise<ConsumeMagicLinkResponse> {
  return apiRequest<ConsumeMagicLinkResponse>(apiRoutes.consume, {
    method: 'POST',
    body: { token },
  });
}

export function logoutSession(): Promise<void> {
  return apiRequest<void>(apiRoutes.logout, { method: 'POST' });
}

export function fetchSessionUser(): Promise<AuthUser> {
  return apiRequest<AuthUser>(apiRoutes.me);
}
