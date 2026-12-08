const DEFAULT_SITE_URL = 'https://za-rulem.org';
const DEFAULT_CACHE_TTL_SECONDS = 300;
const DEFAULT_TIMEOUT_MS = 8000;

type EnvKey =
  | 'CMS_BASE_URL'
  | 'CMS_API_KEY'
  | 'CMS_CACHE_TTL_SECONDS'
  | 'CMS_TIMEOUT_MS'
  | 'LEGACY_API_ORIGIN'
  | 'SITE_URL'
  | 'SITE_NOINDEX';

/**
 * Значения из `.env` (dev, import.meta.env) и из окружения процесса (собранный сервер
 * в контейнере). Приоритет у переменных процесса: в Docker они приходят из compose.
 */
const metaEnv: Readonly<Record<EnvKey, string | undefined>> = {
  CMS_BASE_URL: import.meta.env.CMS_BASE_URL,
  CMS_API_KEY: import.meta.env.CMS_API_KEY,
  CMS_CACHE_TTL_SECONDS: import.meta.env.CMS_CACHE_TTL_SECONDS,
  CMS_TIMEOUT_MS: import.meta.env.CMS_TIMEOUT_MS,
  LEGACY_API_ORIGIN: import.meta.env.LEGACY_API_ORIGIN,
  SITE_URL: import.meta.env.SITE_URL,
  SITE_NOINDEX: import.meta.env.SITE_NOINDEX,
};

function readEnv(key: EnvKey): string | undefined {
  const fromProcess = typeof process === 'undefined' ? undefined : process.env[key];
  if (fromProcess !== undefined && fromProcess.trim() !== '') return fromProcess.trim();
  const fromMeta = metaEnv[key];
  return fromMeta !== undefined && fromMeta.trim() !== '' ? fromMeta.trim() : undefined;
}

function readPositiveInt(key: EnvKey, fallback: number): number {
  const raw = readEnv(key);
  if (raw === undefined) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function readFlag(key: EnvKey): boolean {
  const raw = readEnv(key);
  if (raw === undefined) return false;
  return ['1', 'true', 'yes', 'on'].includes(raw.toLowerCase());
}

export interface SiteEnv {
  readonly siteUrl: string;
  readonly siteNoindex: boolean;
  readonly cmsBaseUrl: string | null;
  readonly cmsApiKey: string | null;
  readonly cmsTimeoutMs: number;
  readonly cmsCacheTtlSeconds: number;
  /** Источник старого API заявок; пусто — приём заявок выключен и отдаёт 503. */
  readonly legacyApiOrigin: string | null;
}

export function getSiteEnv(): SiteEnv {
  return {
    siteUrl: (readEnv('SITE_URL') ?? DEFAULT_SITE_URL).replace(/\/+$/, ''),
    siteNoindex: readFlag('SITE_NOINDEX'),
    cmsBaseUrl: readEnv('CMS_BASE_URL') ?? null,
    cmsApiKey: readEnv('CMS_API_KEY') ?? null,
    cmsTimeoutMs: readPositiveInt('CMS_TIMEOUT_MS', DEFAULT_TIMEOUT_MS),
    cmsCacheTtlSeconds: readPositiveInt('CMS_CACHE_TTL_SECONDS', DEFAULT_CACHE_TTL_SECONDS),
    legacyApiOrigin: readEnv('LEGACY_API_ORIGIN')?.replace(/\/+$/, '') ?? null,
  };
}
