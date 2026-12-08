import type { ApiQuery, ApiRequestOptions, ApiTransport, HttpMethod } from './http';
import type {
  CheckoutResult,
  ClientRequest,
  ClientRequestList,
  CreateDisputePayload,
  CreateRequestPayload,
  CreateResponsePayload,
  Dispute,
  ExecutorCard,
  ExecutorItem,
  ExecutorProfile,
  ExecutorProfileInput,
  ExecutorProfilePatch,
  ExecutorQuery,
  ExecutorRequestList,
  ExecutorResponseList,
  ExecutorSubscription,
  MagicLinkSent,
  Me,
  Paged,
  PlanList,
  PublicMeta,
  PublicRequest,
  PublicRequestList,
  ResponseItem,
  ResponseList,
  TokenResponse,
  VerificationPayload,
} from './types';

export interface ApiClientOptions {
  /** Токен сессии по умолчанию: на SSR страница передаёт cookie один раз. */
  readonly token?: string | null;
}

export interface PublicRequestQuery {
  readonly bbox?: string | null;
  readonly service_type?: string | null;
  readonly status?: string | null;
}

export interface ApiClient {
  meta(): Promise<PublicMeta>;
  executors(query?: ExecutorQuery): Promise<Paged<ExecutorItem>>;
  executor(id: number): Promise<ExecutorCard>;
  publicRequests(query?: PublicRequestQuery): Promise<PublicRequestList>;
  createRequest(payload: CreateRequestPayload): Promise<PublicRequest>;

  requestMagicLink(email: string): Promise<MagicLinkSent>;
  consumeMagicLink(token: string): Promise<TokenResponse>;
  me(): Promise<Me>;
  logout(): Promise<void>;

  myRequests(): Promise<ClientRequestList>;
  myRequest(id: number): Promise<ClientRequest>;
  cancelRequest(id: number): Promise<ClientRequest>;
  requestResponses(id: number): Promise<ResponseList>;
  acceptResponse(id: number): Promise<ResponseItem>;
  openDispute(id: number, payload: CreateDisputePayload): Promise<Dispute>;

  executorProfile(): Promise<ExecutorProfile>;
  createExecutorProfile(payload: ExecutorProfileInput): Promise<ExecutorProfile>;
  updateExecutorProfile(payload: ExecutorProfilePatch): Promise<ExecutorProfile>;
  submitVerification(payload: VerificationPayload): Promise<ExecutorProfile>;
  executorSubscription(): Promise<ExecutorSubscription>;
  executorRequests(query?: { readonly bbox?: string | null; readonly service_type?: string | null }): Promise<ExecutorRequestList>;
  respondToRequest(id: number, payload: CreateResponsePayload): Promise<ResponseItem>;
  withdrawResponse(id: number): Promise<void>;
  myResponses(): Promise<ExecutorResponseList>;

  plans(): Promise<PlanList>;
  checkoutSubscription(planCode: string, idempotencyKey: string): Promise<CheckoutResult>;
}

function idPath(id: number): string {
  return `/${String(id)}`;
}

export function createApiClient(transport: ApiTransport, options: ApiClientOptions = {}): ApiClient {
  const defaultToken = options.token ?? null;

  function call<T>(path: string, method: HttpMethod = 'GET', extra: Omit<ApiRequestOptions, 'method'> = {}): Promise<T> {
    return transport.request<T>(path, { method, token: defaultToken, ...extra });
  }

  function queryOf(query: ExecutorQuery): ApiQuery {
    return {
      service_type: query.service_type ?? undefined,
      city: query.city ?? undefined,
      lat: query.lat ?? undefined,
      lon: query.lon ?? undefined,
      radius_km: query.radius_km ?? undefined,
      page: query.page ?? undefined,
      per_page: query.per_page ?? undefined,
    };
  }

  return {
    meta: () => call('/api/v1/public/meta'),
    executors: (query = {}) => call('/api/v1/public/executors', 'GET', { query: queryOf(query) }),
    executor: (id) => call(`/api/v1/public/executors${idPath(id)}`),
    publicRequests: (query = {}) =>
      call('/api/v1/public/requests', 'GET', {
        query: {
          bbox: query.bbox ?? undefined,
          service_type: query.service_type ?? undefined,
          status: query.status ?? undefined,
        },
      }),
    createRequest: (payload) => call('/api/v1/public/requests', 'POST', { body: payload }),

    requestMagicLink: (email) => call('/api/v1/auth/magic-link', 'POST', { body: { email } }),
    consumeMagicLink: (token) => call('/api/v1/auth/consume', 'POST', { body: { token } }),
    me: () => call('/api/v1/auth/me'),
    logout: () => call('/api/v1/auth/logout', 'POST'),

    myRequests: () => call('/api/v1/me/requests'),
    myRequest: (id) => call(`/api/v1/me/requests${idPath(id)}`),
    cancelRequest: (id) => call(`/api/v1/me/requests${idPath(id)}/cancel`, 'POST'),
    requestResponses: (id) => call(`/api/v1/me/requests${idPath(id)}/responses`),
    acceptResponse: (id) => call(`/api/v1/me/responses${idPath(id)}/accept`, 'POST'),
    openDispute: (id, payload) => call(`/api/v1/me/requests${idPath(id)}/disputes`, 'POST', { body: payload }),

    executorProfile: () => call('/api/v1/executor/profile'),
    createExecutorProfile: (payload) => call('/api/v1/executor/profile', 'POST', { body: payload }),
    updateExecutorProfile: (payload) => call('/api/v1/executor/profile', 'PATCH', { body: payload }),
    submitVerification: (payload) => call('/api/v1/executor/verification', 'POST', { body: payload }),
    executorSubscription: () => call('/api/v1/executor/subscription'),
    executorRequests: (query = {}) =>
      call('/api/v1/executor/requests', 'GET', {
        query: { bbox: query.bbox ?? undefined, service_type: query.service_type ?? undefined },
      }),
    respondToRequest: (id, payload) =>
      call(`/api/v1/executor/requests${idPath(id)}/responses`, 'POST', { body: payload }),
    withdrawResponse: (id) => call(`/api/v1/executor/responses${idPath(id)}`, 'DELETE'),
    myResponses: () => call('/api/v1/me/responses'),

    plans: () => call('/api/v1/billing/plans'),
    checkoutSubscription: (planCode, idempotencyKey) =>
      call('/api/v1/billing/subscriptions/checkout', 'POST', {
        body: { plan_code: planCode },
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
  };
}
