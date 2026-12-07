import type { EntityId, IsoDateTime } from '@/shared/api/types/common';

export type UserRole = 'client' | 'executor' | 'admin';

export interface AuthUser {
  id: EntityId;
  email: string;
  roles: UserRole[];
  is_verified: boolean;
}

export interface MagicLinkRequest {
  email: string;
}

export interface MagicLinkResponse {
  sent: boolean;
  ttl_seconds: number;
}

export interface ConsumeMagicLinkRequest {
  token: string;
}

export interface ConsumeMagicLinkResponse {
  access_token: string;
  token_type: 'bearer';
  expires_in: number;
}

export interface MeResponse extends AuthUser {
  created_at?: IsoDateTime;
  executor_profile?: {
    company_name?: string;
    phone?: string;
    is_verified?: boolean;
  } | null;
}
