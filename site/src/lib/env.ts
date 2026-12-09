const DEFAULT_SITE_URL = 'https://za-rulem.org';
const DEFAULT_CACHE_TTL_SECONDS = 300;
const DEFAULT_TIMEOUT_MS = 8000;
const DEFAULT_API_TIMEOUT_MS = 8000;
const DEFAULT_API_SESSION_COOKIE = 'zr_session';

type EnvKey =
  | 'CMS_BASE_URL'
  | 'CMS_API_KEY'
  | 'CMS_CACHE_TTL_SECONDS'
  | 'CMS_TIMEOUT_MS'
  | 'API_BASE_URL'
  | 'API_TIMEOUT_MS'
  | 'API_SESSION_COOKIE'
  | 'LEGACY_API_ORIGIN'
  | 'W1DO_BASE_URL'
  | 'W1DO_API_KEY'
  | 'SITE_URL'
  | 'SITE_NOINDEX'
  | 'SITE_MARKDOWN_AUTOLINK';

/**
 * Значения из `.env` (dev, import.meta.env) и из окружения процесса (собранный сервер
 * в контейнере). Приоритет у переменных процесса: в Docker они приходят из compose.
 */
const metaEnv: Readonly<Record<EnvKey, string | undefined>> = {
  CMS_BASE_URL: import.meta.env.CMS_BASE_URL,
  CMS_API_KEY: import.meta.env.CMS_API_KEY,
  CMS_CACHE_TTL_SECONDS: import.meta.env.CMS_CACHE_TTL_SECONDS,
  CMS_TIMEOUT_MS: import.meta.env.CMS_TIMEOUT_MS,
  API_BASE_URL: import.meta.env.API_BASE_URL,
  API_TIMEOUT_MS: import.meta.env.API_TIMEOUT_MS,
  API_SESSION_COOKIE: import.meta.env.API_SESSION_COOKIE,
  LEGACY_API_ORIGIN: import.meta.env.LEGACY_API_ORIGIN,
  W1DO_BASE_URL: import.meta.env.W1DO_BASE_URL,
  W1DO_API_KEY: import.meta.env.W1DO_API_KEY,
  SITE_URL: import.meta.env.SITE_URL,
  SITE_NOINDEX: import.meta.env.SITE_NOINDEX,
  SITE_MARKDOWN_AUTOLINK: import.meta.env.SITE_MARKDOWN_AUTOLINK,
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
  /** Страховка рендера: голые внутренние пути в markdown CMS становятся ссылками. */
  readonly markdownAutolink: boolean;
  readonly cmsBaseUrl: string | null;
  readonly cmsApiKey: string | null;
  readonly cmsTimeoutMs: number;
  readonly cmsCacheTtlSeconds: number;
  /** База нашего FastAPI (`backend/`), например `http://localhost:8100`; `null` — не задана. */
  readonly apiBaseUrl: string | null;
  readonly apiTimeoutMs: number;
  /** Имя httpOnly-cookie сессии, которую ставит бэкенд. */
  readonly apiSessionCookie: string;
  /** Источник старого API (чат водителей); пусто — интерактив старого сайта выключен. */
  readonly legacyApiOrigin: string | null;
  /**
   * База платформы w1do, например `https://backend.w1do.ru`; `null` — не задана.
   * `CMS_BASE_URL` — тот же адрес платформы, поэтому он годится как запасной источник.
   */
  readonly w1doBaseUrl: string | null;
  /**
   * Ключ проекта w1do с правом приёма заявок; уходит заголовком `X-Api-Key`.
   * `CMS_API_KEY` — ключ того же проекта: им же работает путь заявок.
   */
  readonly w1doApiKey: string | null;
}

export function getSiteEnv(): SiteEnv {
  return {
    siteUrl: (readEnv('SITE_URL') ?? DEFAULT_SITE_URL).replace(/\/+$/, ''),
    siteNoindex: readFlag('SITE_NOINDEX'),
    markdownAutolink: readFlag('SITE_MARKDOWN_AUTOLINK'),
    cmsBaseUrl: readEnv('CMS_BASE_URL') ?? null,
    cmsApiKey: readEnv('CMS_API_KEY') ?? null,
    cmsTimeoutMs: readPositiveInt('CMS_TIMEOUT_MS', DEFAULT_TIMEOUT_MS),
    cmsCacheTtlSeconds: readPositiveInt('CMS_CACHE_TTL_SECONDS', DEFAULT_CACHE_TTL_SECONDS),
    apiBaseUrl: readEnv('API_BASE_URL')?.replace(/\/+$/, '') ?? null,
    apiTimeoutMs: readPositiveInt('API_TIMEOUT_MS', DEFAULT_API_TIMEOUT_MS),
    apiSessionCookie: readEnv('API_SESSION_COOKIE') ?? DEFAULT_API_SESSION_COOKIE,
    legacyApiOrigin: readEnv('LEGACY_API_ORIGIN')?.replace(/\/+$/, '') ?? null,
    w1doBaseUrl: (readEnv('W1DO_BASE_URL') ?? readEnv('CMS_BASE_URL'))?.replace(/\/+$/, '') ?? null,
    w1doApiKey: readEnv('W1DO_API_KEY') ?? readEnv('CMS_API_KEY') ?? null,
  };
}
