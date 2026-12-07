import type {
  AdminBanner,
  AdminBannerPayload,
  AdminBannerUpdate,
  AdminBannersResponse,
  AdminDashboard,
  AdminDashboardQuery,
  AdminDispute,
  AdminDisputesResponse,
  AdminPartner,
  AdminPartnerPayload,
  AdminPartnersResponse,
  AdminPartnerUpdate,
  AdminPlan,
  AdminPlanPayload,
  AdminPlansResponse,
  AdminPlanUpdate,
  AdminRequest,
  AdminRequestsQuery,
  AdminRequestsResponse,
  AdminUrgencyRule,
  AdminUrgencyRulePayload,
  AdminUrgencyRulesResponse,
  AdminUser,
  AdminUsersQuery,
  AdminUsersResponse,
  ExecutorVerificationResult,
  ManualSubscriptionPayload,
  ManualSubscriptionResult,
  ModerateRequestPayload,
  UpdateAdminRequestPayload,
  UpdateAdminUserPayload,
  UpdateDisputePayload,
  VerifyExecutorPayload,
} from '@/shared/api/types/admin';
import { apiRequest } from '@/shared/api/client';
import { apiRoutes } from '@/shared/config/routes';

export function fetchAdminDashboard(query: AdminDashboardQuery): Promise<AdminDashboard> {
  return apiRequest<AdminDashboard>(apiRoutes.adminDashboard, {
    query: { from: query.from, to: query.to },
  });
}

export function fetchAdminRequests(query: AdminRequestsQuery): Promise<AdminRequestsResponse> {
  return apiRequest<AdminRequestsResponse>(apiRoutes.adminRequests, {
    query: {
      page: query.page,
      per_page: query.per_page,
      sort: query.sort,
      q: query.q,
      service_type: query.service_type,
      status: query.status,
      hot: query.hot,
    },
  });
}

export function moderateAdminRequest(
  requestId: number,
  payload: ModerateRequestPayload,
): Promise<AdminRequest> {
  return apiRequest<AdminRequest>(apiRoutes.adminRequestModerate(requestId), {
    method: 'POST',
    body: payload,
  });
}

export function updateAdminRequest(
  requestId: number,
  payload: UpdateAdminRequestPayload,
): Promise<AdminRequest> {
  return apiRequest<AdminRequest>(apiRoutes.adminRequest(requestId), {
    method: 'PATCH',
    body: payload,
  });
}

export function fetchAdminUsers(query: AdminUsersQuery): Promise<AdminUsersResponse> {
  return apiRequest<AdminUsersResponse>(apiRoutes.adminUsers, {
    query: { q: query.q, role: query.role, page: query.page },
  });
}

export function updateAdminUser(userId: number, payload: UpdateAdminUserPayload): Promise<AdminUser> {
  return apiRequest<AdminUser>(apiRoutes.adminUser(userId), { method: 'PATCH', body: payload });
}

export function verifyAdminExecutor(
  executorId: number,
  payload: VerifyExecutorPayload,
): Promise<ExecutorVerificationResult> {
  return apiRequest<ExecutorVerificationResult>(apiRoutes.adminVerifyExecutor(executorId), {
    method: 'POST',
    body: payload,
  });
}

export function activateManualSubscription(
  payload: ManualSubscriptionPayload,
): Promise<ManualSubscriptionResult> {
  return apiRequest<ManualSubscriptionResult>(apiRoutes.adminManualSubscription, {
    method: 'POST',
    body: payload,
  });
}

export function fetchAdminPlans(): Promise<AdminPlansResponse> {
  return apiRequest<AdminPlansResponse>(apiRoutes.adminPlans);
}

export function createAdminPlan(payload: AdminPlanPayload): Promise<AdminPlan> {
  return apiRequest<AdminPlan>(apiRoutes.adminPlans, { method: 'POST', body: payload });
}

export function updateAdminPlan(planId: number, payload: AdminPlanUpdate): Promise<AdminPlan> {
  return apiRequest<AdminPlan>(apiRoutes.adminPlan(planId), { method: 'PATCH', body: payload });
}

export function fetchAdminPartners(): Promise<AdminPartnersResponse> {
  return apiRequest<AdminPartnersResponse>(apiRoutes.adminPartners);
}

export function createAdminPartner(payload: AdminPartnerPayload): Promise<AdminPartner> {
  return apiRequest<AdminPartner>(apiRoutes.adminPartners, { method: 'POST', body: payload });
}

export function updateAdminPartner(
  partnerId: number,
  payload: AdminPartnerUpdate,
): Promise<AdminPartner> {
  return apiRequest<AdminPartner>(apiRoutes.adminPartner(partnerId), {
    method: 'PATCH',
    body: payload,
  });
}

export function fetchAdminBanners(): Promise<AdminBannersResponse> {
  return apiRequest<AdminBannersResponse>(apiRoutes.adminBanners);
}

export function createAdminBanner(payload: AdminBannerPayload): Promise<AdminBanner> {
  return apiRequest<AdminBanner>(apiRoutes.adminBanners, { method: 'POST', body: payload });
}

export function updateAdminBanner(
  bannerId: number,
  payload: AdminBannerUpdate,
): Promise<AdminBanner> {
  return apiRequest<AdminBanner>(apiRoutes.adminBanner(bannerId), {
    method: 'PATCH',
    body: payload,
  });
}

export function fetchAdminUrgencyRules(): Promise<AdminUrgencyRulesResponse> {
  return apiRequest<AdminUrgencyRulesResponse>(apiRoutes.adminUrgencyRules);
}

export function createAdminUrgencyRule(
  payload: AdminUrgencyRulePayload,
): Promise<AdminUrgencyRule> {
  return apiRequest<AdminUrgencyRule>(apiRoutes.adminUrgencyRules, {
    method: 'POST',
    body: payload,
  });
}

export function fetchAdminDisputes(): Promise<AdminDisputesResponse> {
  return apiRequest<AdminDisputesResponse>(apiRoutes.adminDisputes);
}

export function updateAdminDispute(
  disputeId: number,
  payload: UpdateDisputePayload,
): Promise<AdminDispute> {
  return apiRequest<AdminDispute>(apiRoutes.adminDispute(disputeId), {
    method: 'PATCH',
    body: payload,
  });
}
