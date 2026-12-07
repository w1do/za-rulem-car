import type { EntityId, IsoDateTime } from '@/shared/api/types/common';

export type VerificationStatus = 'none' | 'pending' | 'approved' | 'rejected';
export type SubscriptionStatus = 'active' | 'expired' | 'none' | 'cancelled';

export interface ExecutorProfile {
  id?: EntityId;
  user_id?: EntityId;
  company_name: string;
  description?: string | null;
  phone?: string | null;
  is_verified: boolean;
  verification_status?: VerificationStatus;
  created_at?: IsoDateTime;
  updated_at?: IsoDateTime;
}

export interface ExecutorProfilePayload {
  company_name: string;
  description?: string;
  phone: string;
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
