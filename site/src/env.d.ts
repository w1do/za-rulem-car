/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly CMS_BASE_URL?: string;
  readonly CMS_API_KEY?: string;
  readonly CMS_CACHE_TTL_SECONDS?: string;
  readonly CMS_TIMEOUT_MS?: string;
  readonly API_BASE_URL?: string;
  readonly API_TIMEOUT_MS?: string;
  readonly API_SESSION_COOKIE?: string;
  readonly W1DO_BASE_URL?: string;
  readonly W1DO_API_KEY?: string;
  readonly SITE_URL?: string;
  readonly SITE_NOINDEX?: string;
  readonly BOT_URL?: string;
  readonly YANDEX_METRIKA_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare namespace App {
  interface Locals {
    /**
     * Город запроса из middleware: первый сегмент адреса или cookie `zr_city`.
     * `null` — город не определён, шапка показывает «Город».
     */
    city: { readonly slug: string; readonly name: string } | null;
  }
}
