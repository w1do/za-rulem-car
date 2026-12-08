import { getSiteEnv } from '../env';
import { createApiClient } from './client';
import type { ApiClient } from './client';
import { ApiConfigError } from './errors';
import { createApiTransport } from './http';

/**
 * Серверный клиент нашего FastAPI для SSR: абсолютная база из `API_BASE_URL`
 * и Bearer-токен из cookie сессии, которую поставил бэкенд.
 */
export function getServerApi(token: string | null = null): ApiClient {
  const env = getSiteEnv();
  if (env.apiBaseUrl === null) {
    throw new ApiConfigError('API_BASE_URL не задана — каталог, заявки и кабинеты выключены');
  }
  return createApiClient(
    createApiTransport({ baseUrl: env.apiBaseUrl, timeoutMs: env.apiTimeoutMs }),
    { token },
  );
}

/** Токен сессии из cookie: имя задаётся `API_SESSION_COOKIE` (по умолчанию `zr_session`). */
export function sessionTokenFrom(cookies: { get(name: string): { value: string } | undefined }): string | null {
  const value = cookies.get(getSiteEnv().apiSessionCookie)?.value;
  return value === undefined || value === '' ? null : value;
}
