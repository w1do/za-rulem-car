import { ApiError, ApiNotFoundError } from './errors';

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface ApiQuery {
  readonly [key: string]: string | number | boolean | null | undefined;
}

export interface ApiRequestOptions {
  readonly method?: HttpMethod;
  readonly query?: ApiQuery;
  readonly body?: unknown;
  readonly token?: string | null;
  /** Дополнительные заголовки, например `Idempotency-Key` у создания платежа. */
  readonly headers?: Readonly<Record<string, string>>;
  readonly signal?: AbortSignal;
}

export interface ApiTransport {
  request<T>(path: string, options?: ApiRequestOptions): Promise<T>;
}

export interface ApiTransportOptions {
  readonly baseUrl: string;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function buildUrl(baseUrl: string, path: string, query?: ApiQuery): string {
  const params = new URLSearchParams();
  if (query !== undefined) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) continue;
      params.set(key, String(value));
    }
  }
  const queryString = params.toString();
  const joined = `${baseUrl.replace(/\/+$/, '')}${path}`;
  return queryString === '' ? joined : `${joined}?${queryString}`;
}

function parseRetryAfter(headers: Headers): number | null {
  const raw = headers.get('retry-after');
  if (raw === null) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function errorFromResponse(status: number, payload: unknown, retryAfter: number | null): ApiError {
  const envelope = isRecord(payload) && isRecord(payload['error']) ? payload['error'] : null;
  const code = envelope !== null && typeof envelope['code'] === 'string' ? envelope['code'] : `http_${status}`;
  const message =
    envelope !== null && typeof envelope['message'] === 'string'
      ? envelope['message']
      : `API ответил ошибкой ${status}`;
  const details = envelope !== null ? (envelope['details'] ?? null) : null;
  if (status === 404) return new ApiNotFoundError(message, { code, details, retryAfterSeconds: retryAfter });
  return new ApiError(message, { status, code, details, retryAfterSeconds: retryAfter });
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/**
 * HTTP-транспорт нашего API: таймаут, Bearer-токен, конверт ошибок.
 * `baseUrl` бывает абсолютным (`API_BASE_URL` на SSR) и относительным
 * (`/api/platform` в браузере — first-party прокси сайта).
 */
export function createApiTransport(options: ApiTransportOptions): ApiTransport {
  const timeoutMs = options.timeoutMs ?? 8000;
  const fetchImpl = options.fetchImpl ?? fetch;

  async function request<T>(path: string, requestOptions: ApiRequestOptions = {}): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, timeoutMs);
    const callerSignal = requestOptions.signal;
    const forwardAbort = (): void => {
      controller.abort();
    };
    callerSignal?.addEventListener('abort', forwardAbort, { once: true });

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (requestOptions.body !== undefined) headers['Content-Type'] = 'application/json';
    if (requestOptions.token !== undefined && requestOptions.token !== null && requestOptions.token !== '') {
      headers['Authorization'] = `Bearer ${requestOptions.token}`;
    }
    if (requestOptions.headers !== undefined) Object.assign(headers, requestOptions.headers);

    let response: Response;
    try {
      response = await fetchImpl(buildUrl(options.baseUrl, path, requestOptions.query), {
        method: requestOptions.method ?? 'GET',
        headers,
        ...(requestOptions.body === undefined ? {} : { body: JSON.stringify(requestOptions.body) }),
        signal: controller.signal,
      });
    } catch (error) {
      const timedOut = controller.signal.aborted && callerSignal?.aborted !== true;
      throw new ApiError(timedOut ? `API не ответил за ${timeoutMs} мс` : 'API недоступен', {
        status: 0,
        code: timedOut ? 'timeout' : 'network',
        cause: error,
      });
    } finally {
      clearTimeout(timer);
      callerSignal?.removeEventListener('abort', forwardAbort);
    }

    const text = await response.text();
    const payload: unknown = text === '' ? null : safeJson(text);

    if (!response.ok) {
      throw errorFromResponse(response.status, payload, parseRetryAfter(response.headers));
    }
    if (response.status === 204 || text === '') return undefined as T;
    if (payload === null) {
      throw new ApiError('API вернул ответ, который не разобрать как JSON', {
        status: 0,
        code: 'invalid_response',
      });
    }
    return payload as T;
  }

  return { request };
}
