import type {
  EntityId,
  IsoDateTime,
  MoneyMinor,
  Paginated,
  PaginationParams,
} from '@/shared/api/types/common';
import type { BannerPlacement } from '@/shared/api/types/catalog';
import type { UserRole } from '@/shared/api/types/auth';

export interface AdminDashboardRequests {
  total: number;
  new: number;
  overdue: number;
  hot: number;
}

export interface AdminDashboardResponses {
  total: number;
  accepted: number;
}

export interface AdminDashboardSubscriptions {
  active: number;
  new: number;
  payments_minor: MoneyMinor;
}

export interface AdminDashboardPartners {
  clicks: number;
  impressions: number;
}

export interface AdminDashboardPoint {
  date: string;
  requests: number;
  responses: number;
  payments_minor: MoneyMinor;
}

export interface AdminDashboardPeriod {
  from: string;
  to: string;
}

export interface AdminDashboard {
  period: AdminDashboardPeriod;
  requests: AdminDashboardRequests;
  responses: AdminDashboardResponses;
  subscriptions: AdminDashboardSubscriptions;
  partners: AdminDashboardPartners;
  series: AdminDashboardPoint[];
}

export interface AdminDashboardQuery {
  from?: string;
  to?: string;
}

export interface AdminRequest {
  id: EntityId;
  service_type: string;
  lat: number;
  lon: number;
  contact_name: string;
  contact_phone: string;
  contact_email: string | null;
  comment: string | null;
  urgency: string;
  urgency_amount_minor: MoneyMinor;
  status: string;
  moderation_status: string;
  moderation_reason: string | null;
  published_at: IsoDateTime | null;
  responses_count: number;
  client_user_id: EntityId | null;
  client_email: string | null;
  created_at: IsoDateTime;
}

export interface AdminRequestsQuery extends PaginationParams {
  sort?: string;
  q?: string;
  service_type?: string;
  status?: string;
  hot?: boolean;
}

export type AdminRequestsResponse = Paginated<AdminRequest>;

export interface ModerateRequestPayload {
  decision: 'approve' | 'reject';
  reason?: string;
}

export interface UpdateAdminRequestPayload {
  status?: string;
}

export interface AdminUser {
  id: EntityId;
  email: string;
  roles: UserRole[];
  is_active: boolean;
  is_verified: boolean | null;
  created_at: IsoDateTime;
  requests_count: number;
  subscription_status: string | null;
  executor_verified: boolean | null;
}

export interface AdminUsersQuery {
  q?: string;
  role?: UserRole;
  page?: number;
}

export type AdminUsersResponse = Paginated<AdminUser>;

export interface UpdateAdminUserPayload {
  roles?: UserRole[];
}

export interface VerifyExecutorPayload {
  approved: boolean;
  reason?: string;
}

export interface ExecutorVerificationResult {
  user_id: EntityId;
  verification_status: string;
  reason: string | null;
  verified_at: IsoDateTime | null;
}

export interface AdminPlan {
  id: EntityId;
  code: string;
  name: string;
  description: string | null;
  price_minor: MoneyMinor;
  currency: string;
  interval: string;
  features: string[];
  is_active: boolean;
}

export interface AdminPlanPayload {
  code: string;
  name: string;
  description?: string;
  price_minor: MoneyMinor;
  interval: string;
  features: string[];
  is_active: boolean;
}

export type AdminPlanUpdate = Partial<Omit<AdminPlanPayload, 'code'>>;

export interface AdminPlansResponse {
  items: AdminPlan[];
  total?: number;
}

export interface ManualSubscriptionPayload {
  user_id: EntityId;
  plan_code: string;
  months: number;
}

export interface ManualSubscriptionResult {
  user_id: EntityId;
  plan_code: string;
  status: string;
  started_at: IsoDateTime;
  expires_at: IsoDateTime;
}

export interface PartnerLink {
  title: string;
  target_url: string;
  clicks?: number;
}

export type PartnerLinkPayload = Pick<PartnerLink, 'title' | 'target_url'>;

export interface AdminPartner {
  id: EntityId;
  slug: string;
  name: string;
  category: string;
  description: string | null;
  address: string;
  lat: number;
  lon: number;
  logo_url: string | null;
  links: PartnerLink[];
  is_ad: boolean;
  is_active: boolean;
  moderation_status: string;
}

export interface AdminPartnerPayload {
  slug: string;
  name: string;
  category: string;
  address: string;
  lat: number;
  lon: number;
  description?: string;
  logo_url?: string;
  links?: PartnerLinkPayload[];
  is_ad?: boolean;
  is_active?: boolean;
}

export type AdminPartnerUpdate = Partial<Omit<AdminPartnerPayload, 'slug'>>;

export interface AdminPartnersResponse {
  items: AdminPartner[];
  total?: number;
}

export interface AdminBanner {
  id: EntityId;
  title: string;
  image_url: string;
  target_url: string;
  placement: BannerPlacement;
  valid_from: IsoDateTime | null;
  valid_to: IsoDateTime | null;
  is_active: boolean;
}

export interface AdminBannerPayload {
  title: string;
  image_url: string;
  target_url: string;
  placement: BannerPlacement;
  valid_from?: string;
  valid_to?: string;
  is_active?: boolean;
}

export type AdminBannerUpdate = Partial<AdminBannerPayload>;

export interface AdminBannersResponse {
  items: AdminBanner[];
  total?: number;
}

export interface UrgencyAmounts {
  standard: MoneyMinor;
  urgent: MoneyMinor;
  critical: MoneyMinor;
}

export interface AdminUrgencyRule {
  id: EntityId;
  version: number;
  amounts: UrgencyAmounts;
  valid_from: IsoDateTime;
  valid_to: IsoDateTime | null;
}

export interface AdminUrgencyRulePayload {
  amounts: UrgencyAmounts;
}

export interface AdminUrgencyRulesResponse {
  items: AdminUrgencyRule[];
  total?: number;
}

export interface AdminDispute {
  id: EntityId;
  request_id: EntityId;
  opened_by_user_id: EntityId;
  reason: string;
  comment?: string | null;
  status: string;
  resolution: string | null;
  created_at: IsoDateTime;
}

export interface AdminDisputesResponse {
  items: AdminDispute[];
  total?: number;
}

export interface UpdateDisputePayload {
  status: string;
  resolution: string;
}
