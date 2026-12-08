import { createApiClient } from './client';
import type { ApiClient } from './client';
import { createApiTransport } from './http';

/**
 * Клиент для островов: ходит на same-origin прокси `/api/platform`,
 * поэтому session-cookie остаётся first-party и CORS не нужен.
 */
export function createBrowserApi(): ApiClient {
  return createApiClient(createApiTransport({ baseUrl: '/api/platform' }));
}
