import { createCmsClient } from './client';
import type { CmsClient } from './client';
import { CmsConfigError } from './errors';
import { getSiteEnv } from '../env';

let client: CmsClient | null = null;

/**
 * Клиент CMS на процесс: кэш ответов с TTL живёт вместе с ним,
 * поэтому правка в CMS видна на сайте не позже `CMS_CACHE_TTL_SECONDS`.
 */
export function getCmsClient(): CmsClient {
  if (client !== null) return client;

  const env = getSiteEnv();
  if (env.cmsBaseUrl === null || env.cmsApiKey === null) {
    throw new CmsConfigError('CMS_BASE_URL и CMS_API_KEY не заданы — публичный API CMS недоступен');
  }

  client = createCmsClient({
    baseUrl: env.cmsBaseUrl,
    apiKey: env.cmsApiKey,
    timeoutMs: env.cmsTimeoutMs,
    cacheTtlMs: env.cmsCacheTtlSeconds * 1000,
  });
  return client;
}

/** Сброс клиента — для тестов и диагностики. */
export function resetCmsClient(): void {
  client = null;
}
