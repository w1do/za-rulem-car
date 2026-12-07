import type {
  EntityId,
  IsoDateTime,
  MoneyMinor,
  Paginated,
  PaginationParams,
} from '@/shared/api/types/common';
import type { MyRequest } from '@/shared/api/types/requests';
import type { UserRole } from '@/shared/api/types/auth';

export interface DashboardMetrics {
  requests_created: number;
  requests_active: number;
  requests_hot: number;
  responses_created: number;
  payments_count: number;
  payments_amount_minor: MoneyMinor;
  subscriptions_active: number;
  disputes_open: number;
  users_total: number;
}

export interface DashboardPoint {
  date: string;
  requests: number;
  responses: number;
  payments: number;
  revenue_minor: MoneyMinor;
}

export interface AdminDashboard {
  from: string;
  to: string;
  metrics: DashboardMetrics;
  series: DashboardPoint[];
}

export interface AdminDashboardQuery {
  from: string;
  to: string;
}

export interface AdminRequest extends MyRequest {
  author_email?: string;
  user_email?: string;
  is_hot?: boolean;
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
  is_verified: boolean;
  created_at?: IsoDateTime;
  requests_count?: number;
  subscription_status?: string | null;
  executor_verified?: boolean;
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

export interface AdminPlan {
  id: EntityId;
  code: string;
  name: string;
  price_minor: MoneyMinor;
  interval: string;
  description?: string | null;
  features?: string[];
  is_active: boolean;
  created_at?: IsoDateTime;
}

export interface AdminPlanPayload {
  code: string;
  name: string;
  price_minor: MoneyMinor;
  interval: string;
  description?: string;
  features?: string[];
  is_active?: boolean;
}

export interface AdminPlansResponse {
  items: AdminPlan[];
  total?: number;
}

export interface ManualSubscriptionPayload {
  user_id: EntityId;
  plan_code: string;
  months: number;
}

export interface PartnerLink {
  id?: EntityId;
  title: string;
  url: string;
}

export interface AdminPartner {
  id: EntityId;
  name: string;
  category: string;
  address: string;
  lat: number;
  lon: number;
  description?: string | null;
  logo_url?: string | null;
  links?: PartnerLink[];
  starts_at?: IsoDateTime | null;
  ends_at?: IsoDateTime | null;
  is_ad?: boolean;
  is_active?: boolean;
  status?: string;
  created_at?: IsoDateTime;
}

export interface AdminPartnerPayload {
  name: string;
  category: string;
  address: string;
  lat: number;
  lon: number;
  description?: string;
  logo_url?: string;
  links?: PartnerLink[];
  starts_at?: string;
  ends_at?: string;
  is_ad?: boolean;
  is_active?: boolean;
}

export interface AdminPartnersResponse {
  items: AdminPartner[];
  total?: number;
}

export interface AdminBanner {
  id: EntityId;
  title: string;
  image_url?: string | null;
  target_url?: string | null;
  placement: string;
  starts_at?: IsoDateTime | null;
  ends_at?: IsoDateTime | null;
  is_active: boolean;
  is_ad?: boolean;
  created_at?: IsoDateTime;
}

export interface AdminBannerPayload {
  title: string;
  image_url?: string;
  target_url?: string;
  placement: string;
  starts_at?: string;
  ends_at?: string;
  is_active?: boolean;
}

export interface AdminBannersResponse {
  items: AdminBanner[];
  total?: number;
}

export type UrgencyRuleKind = 'percent' | 'fixed';

export interface AdminUrgencyRule {
  id: EntityId;
  version: number;
  urgency_level: string;
  kind: UrgencyRuleKind;
  value: number;
  is_active: boolean;
  note?: string | null;
  created_at: IsoDateTime;
}

export interface AdminUrgencyRulePayload {
  urgency_level: string;
  kind: UrgencyRuleKind;
  value: number;
  is_active?: boolean;
  note?: string;
}

export interface AdminUrgencyRulesResponse {
  items: AdminUrgencyRule[];
  total?: number;
}

export interface AdminDispute {
  id: EntityId;
  request_id: EntityId;
  user_id?: EntityId;
  user_email?: string;
  reason: string;
  comment?: string | null;
  status: string;
  resolution_comment?: string | null;
  created_at: IsoDateTime;
  updated_at?: IsoDateTime;
}

export interface AdminDisputesResponse {
  items: AdminDispute[];
  total?: number;
}

export interface UpdateDisputePayload {
  status: string;
  comment?: string;
}
