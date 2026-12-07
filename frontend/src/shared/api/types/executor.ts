import type { EntityId, IsoDateTime } from '@/shared/api/types/common';

export type VerificationStatus = 'none' | 'pending' | 'approved' | 'rejected';
export type SubscriptionStatus = 'active' | 'expired' | 'none' | 'canceled' | 'pending' | 'past_due';

export interface ExecutorProfile {
  user_id: EntityId;
  company_name: string;
  description: string | null;
  service_types: string[];
  base_lat: number;
  base_lon: number;
  radius_km: number;
  phone: string | null;
  verification_status: VerificationStatus;
  verification_reason: string | null;
  verified_at: IsoDateTime | null;
  documents_count: number;
}

export interface ExecutorProfilePayload {
  company_name: string;
  description?: string;
  service_types: string[];
  base_lat: number;
  base_lon: number;
  radius_km: number;
  phone?: string;
}

export interface VerificationDocument {
  kind: string;
  url: string;
}

export interface ExecutorVerificationPayload {
  phone: string;
  documents: VerificationDocument[];
}

export interface ExecutorSubscription {
  plan_code: string | null;
  status: SubscriptionStatus;
  expires_at: IsoDateTime | null;
}
