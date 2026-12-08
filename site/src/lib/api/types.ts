/**
 * Типы нашего FastAPI-маркетплейса (`backend/app/modules/<module>/api/schemas.py`).
 * Отдельно от CMS w1do: конверты, идентификаторы и ошибки здесь свои.
 */

export type ServiceType = 'fuel_delivery' | 'tech_help';
export type UrgencyLevel = 'standard' | 'urgent' | 'critical';
export type RequestStatus =
  | 'pending_payment'
  | 'new'
  | 'has_responses'
  | 'accepted'
  | 'completed'
  | 'canceled'
  | 'rejected'
  | 'expired';
export type ResponseStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';
export type VerificationStatus = 'none' | 'pending' | 'approved' | 'rejected';
export type ModerationStatus = 'pending' | 'approved' | 'rejected';
export type UrgencyPaymentStatus = 'not_required' | 'pending' | 'paid';
export type PaymentStatus = 'none' | 'pending' | 'paid';
export type Role = 'client' | 'executor' | 'admin';

export interface MetaOption {
  readonly value: string;
  readonly label: string;
}

export interface UrgencyOption extends MetaOption {
  readonly amount_minor: number;
}

export interface PublicMeta {
  readonly service_types: readonly MetaOption[];
  readonly urgency_levels: readonly UrgencyOption[];
  readonly cities: readonly MetaOption[];
}

export interface Paged<TItem> {
  readonly items: readonly TItem[];
  readonly total: number;
  readonly page: number;
  readonly per_page: number;
}

export interface ExecutorItem {
  readonly id: number;
  readonly display_name: string;
  readonly city: string;
  readonly service_types: readonly ServiceType[];
  readonly rating: number | null;
  readonly reviews_count: number;
  readonly deals_count: number;
  readonly is_available: boolean;
  readonly distance_km: number | null;
}

export interface ExecutorCard extends ExecutorItem {
  readonly description: string | null;
}

export interface PublicRequest {
  readonly id: number;
  readonly service_type: ServiceType;
  readonly lat: number;
  readonly lon: number;
  readonly urgency: UrgencyLevel;
  readonly status: RequestStatus;
  readonly created_at: string;
  readonly responses_count: number;
  readonly is_masked: boolean;
  readonly my_response_id: number | null;
  readonly my_response_price_minor: number | null;
}

export interface ClientRequest extends PublicRequest {
  readonly contact_name: string;
  readonly contact_phone: string;
  readonly contact_email: string | null;
  readonly comment: string | null;
  readonly urgency_amount_minor: number;
  readonly urgency_payment_status: UrgencyPaymentStatus;
  readonly payment_status: PaymentStatus;
  readonly moderation_status: ModerationStatus;
  readonly moderation_reason: string | null;
  readonly urgency_rule_version: number | null;
}

export interface ExecutorRequest extends PublicRequest {
  readonly contact_name: string;
  readonly contact_phone: string;
  readonly contact_email: string | null;
  readonly comment: string | null;
}

export interface ResponseItem {
  readonly id: number;
  readonly request_id: number;
  readonly executor_user_id: number;
  readonly executor_company_name: string;
  readonly executor_phone: string | null;
  readonly message: string;
  readonly price_minor: number;
  readonly status: ResponseStatus;
  readonly created_at: string;
}

export interface ExecutorResponseItem {
  readonly id: number;
  readonly request_id: number;
  readonly request_status: RequestStatus;
  readonly request_service_type: ServiceType;
  readonly message: string;
  readonly price_minor: number;
  readonly status: ResponseStatus;
  readonly created_at: string;
}

export interface ResponseList {
  readonly items: readonly ResponseItem[];
  readonly total: number;
}

export interface ExecutorResponseList {
  readonly items: readonly ExecutorResponseItem[];
  readonly total: number;
}

export interface ClientRequestList {
  readonly items: readonly ClientRequest[];
  readonly total: number;
}

export interface ExecutorRequestList {
  readonly items: readonly ExecutorRequest[];
  readonly total: number;
}

export interface PublicRequestList {
  readonly items: readonly PublicRequest[];
  readonly total: number;
}

export interface CreateRequestPayload {
  readonly service_type: ServiceType;
  readonly lat: number;
  readonly lon: number;
  readonly contact_name: string;
  readonly contact_phone: string;
  readonly contact_email?: string | null;
  readonly comment?: string | null;
  readonly urgency?: UrgencyLevel;
}

export interface CreateResponsePayload {
  readonly message: string;
  readonly price_minor: number;
}

export interface CreateDisputePayload {
  readonly reason: string;
  readonly comment?: string | null;
}

export interface Dispute {
  readonly id: number;
  readonly request_id: number;
  readonly reason: string;
  readonly comment: string | null;
  readonly status: 'open' | 'in_review' | 'resolved' | 'rejected';
  readonly resolution: string | null;
  readonly created_at: string;
}

export interface MagicLinkSent {
  readonly sent: boolean;
  readonly ttl_seconds: number;
}

export interface TokenResponse {
  readonly access_token: string;
  readonly token_type: 'bearer';
  readonly expires_in: number;
}

export interface Me {
  readonly id: number;
  readonly email: string;
  readonly roles: readonly Role[];
  readonly is_verified: boolean;
}

export interface ExecutorProfile {
  readonly user_id: number;
  readonly company_name: string;
  readonly city: string;
  readonly description: string | null;
  readonly service_types: readonly ServiceType[];
  readonly base_lat: number;
  readonly base_lon: number;
  readonly radius_km: number;
  readonly is_available: boolean;
  readonly rating: number | null;
  readonly reviews_count: number;
  readonly phone: string | null;
  readonly verification_status: VerificationStatus;
  readonly verification_reason: string | null;
  readonly verified_at: string | null;
  readonly documents_count: number;
}

export interface ExecutorProfileInput {
  readonly company_name: string;
  readonly city?: string | null;
  readonly description?: string | null;
  readonly phone?: string | null;
  readonly service_types: readonly ServiceType[];
  readonly base_lat: number;
  readonly base_lon: number;
  readonly radius_km: number;
  readonly is_available?: boolean;
}

export type ExecutorProfilePatch = Partial<ExecutorProfileInput>;

export interface VerificationDocument {
  readonly kind: string;
  readonly url: string;
}

export interface VerificationPayload {
  readonly phone: string;
  readonly documents: readonly VerificationDocument[];
}

export interface ExecutorSubscription {
  readonly plan_code: string | null;
  readonly status: 'active' | 'expired' | 'canceled' | 'past_due' | 'none';
  readonly expires_at: string | null;
}

export interface Plan {
  readonly code: string;
  readonly name: string;
  readonly price_minor: number;
  readonly currency: string;
  readonly interval: 'month' | 'year';
  readonly features: readonly string[];
  readonly is_active: boolean;
}

export interface PlanList {
  readonly items: readonly Plan[];
}

/** Ответ оформления подписки: номер платежа и ссылка на оплату (пустая — оплата вручную). */
export interface CheckoutResult {
  readonly payment_id: string;
  readonly payment_url: string;
}

export interface ExecutorQuery {
  readonly service_type?: ServiceType | null;
  readonly city?: string | null;
  readonly lat?: number | null;
  readonly lon?: number | null;
  readonly radius_km?: number | null;
  readonly page?: number | null;
  readonly per_page?: number | null;
}
