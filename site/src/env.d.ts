/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly CMS_BASE_URL?: string;
  readonly CMS_API_KEY?: string;
  readonly CMS_CACHE_TTL_SECONDS?: string;
  readonly CMS_TIMEOUT_MS?: string;
  readonly API_BASE_URL?: string;
  readonly API_TIMEOUT_MS?: string;
  readonly API_SESSION_COOKIE?: string;
  readonly SITE_URL?: string;
  readonly SITE_NOINDEX?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
