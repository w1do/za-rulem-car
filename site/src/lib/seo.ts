/** Слой SEO: абсолютные адреса, JSON-LD и нормализация путей. */

export const SITE_NAME = 'За рулём';

export type JsonLdObject = Record<string, unknown>;

/** База для разбора относительных значений CMS в пути. */
const CMS_URL_BASE = 'https://cms.invalid';

/** Сегменты адресов самой CMS: на сайте таких разделов нет. */
const CMS_PATH_SEGMENTS: ReadonlySet<string> = new Set(['cities', 'docs', 'categories', 'posts']);

export function normalizePath(path: string): string {
  if (path === '') return '/';
  const withoutQuery = path.split(/[?#]/)[0] ?? path;
  const withLeadingSlash = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  const trimmed = withLeadingSlash.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

export function absoluteUrl(path: string, siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  if (/^https?:\/\//.test(path)) return path;
  const normalized = normalizePath(path);
  return normalized === '/' ? `${base}/` : `${base}${normalized}`;
}

/** Путь из значения CMS: `https://za-rulem.org/cities/moscow` → `/cities/moscow`. */
export function cmsPath(value: string): string {
  return normalizePath(new URL(value, CMS_URL_BASE).pathname);
}

/**
 * Канонический адрес страницы задаёт сайт: маршрут из `routes.ts`. Значение
 * `seo.canonical` из CMS описывает адреса самой CMS (`/cities/moscow`,
 * `/docs/about`), поэтому принимается, только если совпадает с маршрутом;
 * расхождение — повод поправить данные и пишется в лог.
 */
export function canonicalPath(routePath: string, cmsCanonical?: string | null): string {
  const route = normalizePath(routePath);
  if (cmsCanonical === null || cmsCanonical === undefined || cmsCanonical.trim() === '') return route;
  if (cmsPath(cmsCanonical) !== route) {
    console.warn(
      `[seo] seo.canonical «${cmsCanonical}» не совпадает с маршрутом «${route}» — canonical строим по маршруту`,
    );
  }
  return route;
}

/** Адрес для `<link rel="canonical">`; `null` — страницу не канонизируем (404, noindex-ответ). */
export function canonicalLinkUrl(pagePath: string | null, siteUrl: string): string | null {
  return pagePath === null ? null : absoluteUrl(pagePath, siteUrl);
}

export function organizationJsonLd(siteUrl: string): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: absoluteUrl('/', siteUrl),
    description: 'Сервис помощи водителям: техпомощь на дороге, доставка топлива, цены на бензин и трассы.',
  };
}

export function websiteJsonLd(siteUrl: string): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: absoluteUrl('/', siteUrl),
    inLanguage: 'ru-RU',
  };
}

export interface LocalBusinessInput {
  readonly name: string;
  readonly siteUrl: string;
  readonly city?: string | null;
  readonly description?: string | null;
}

/** AutomotiveBusiness — подтип LocalBusiness, когда адрес и город ещё не подтверждены. */
export function automotiveBusinessJsonLd(input: LocalBusinessInput): JsonLdObject {
  const schema: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'AutomotiveBusiness',
    name: input.name,
    url: absoluteUrl('/', input.siteUrl),
  };
  if (input.description !== undefined && input.description !== null && input.description !== '') {
    schema['description'] = input.description;
  }
  if (input.city !== undefined && input.city !== null && input.city !== '') {
    schema['areaServed'] = { '@type': 'City', name: input.city };
  }
  return schema;
}

export interface ServiceJsonLdInput {
  readonly name: string;
  readonly url: string;
  readonly description?: string | null;
  readonly city?: string | null;
  readonly priceMinor?: number | null;
}

export function serviceJsonLd(input: ServiceJsonLdInput): JsonLdObject {
  const schema: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: input.name,
    url: input.url,
  };
  if (input.description !== undefined && input.description !== null && input.description !== '') {
    schema['description'] = input.description;
  }
  if (input.city !== undefined && input.city !== null && input.city !== '') {
    schema['areaServed'] = { '@type': 'City', name: input.city };
  }
  if (input.priceMinor !== undefined && input.priceMinor !== null) {
    schema['offers'] = {
      '@type': 'Offer',
      priceCurrency: 'RUB',
      price: (input.priceMinor / 100).toFixed(2),
    };
  }
  return schema;
}

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

export function faqPageJsonLd(items: readonly FaqItem[]): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

export interface ArticleJsonLdInput {
  readonly headline: string;
  readonly url: string;
  readonly description: string | null;
  readonly datePublished: string | null;
}

/**
 * Статья блога, когда CMS не отдала готовую разметку в `seo.json_ld`.
 * Тип `BlogPosting` — требование навыка постинга; билдер используется только постами.
 */
export function articleJsonLd(input: ArticleJsonLdInput): JsonLdObject {
  const schema: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: input.headline,
    url: input.url,
  };
  if (input.description !== null) schema['description'] = input.description;
  if (input.datePublished !== null) schema['datePublished'] = input.datePublished;
  return schema;
}

/**
 * Разметка поста блога: CMS может отдать `seo.json_ld` с типом `Article`,
 * а навык постинга требует `BlogPosting`. Меняем только тип самого объекта,
 * вложенные узлы (`FAQPage`, `BreadcrumbList`, ответы) остаются как есть.
 */
export function blogPostJsonLd(schema: JsonLdObject): JsonLdObject {
  return withBlogPostingType(schema) as JsonLdObject;
}

function withBlogPostingType(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => withBlogPostingType(item));
  if (typeof value !== 'object' || value === null) return value;
  const record = value as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(record)) {
    result[key] = key === '@type' && item === 'Article' ? 'BlogPosting' : withBlogPostingType(item);
  }
  return result;
}

/** В разметке остался хоть один объект схемы (не пустой `@graph`). */
export function jsonLdHasContent(schema: JsonLdObject): boolean {
  if (Array.isArray(schema['@graph'])) return schema['@graph'].length > 0;
  return schema['@type'] !== undefined;
}

/** Убирает из разметки объекты заданного типа: крошки CMS на сайте не нужны. */
export function withoutJsonLdType(schema: JsonLdObject, type: string): JsonLdObject | null {
  const cleaned = withoutType(schema, type);
  if (cleaned === null) return null;
  const result = cleaned as JsonLdObject;
  return jsonLdHasContent(result) ? result : null;
}

function withoutType(value: unknown, type: string): unknown {
  if (Array.isArray(value)) {
    const items = value.map((item) => withoutType(item, type)).filter((item) => item !== null);
    return items;
  }
  if (typeof value !== 'object' || value === null) return value;
  const record = value as Record<string, unknown>;
  if (record['@type'] === type) return null;
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(record)) {
    const cleaned = withoutType(item, type);
    if (cleaned !== null) result[key] = cleaned;
  }
  return result;
}

/**
 * Разметка CMS с адресами самой CMS (`/cities/moscow`) в `url`/`@id`:
 * заменяем такие ссылки на адрес текущей страницы, сохраняя фрагмент.
 */
export function sanitizeJsonLd(schema: JsonLdObject, pagePath: string, siteUrl: string): JsonLdObject {
  const pageUrl = absoluteUrl(pagePath, siteUrl);
  return replaceCmsUrls(schema, pageUrl, siteUrl) as JsonLdObject;
}

function replaceCmsUrls(value: unknown, pageUrl: string, siteUrl: string): unknown {
  if (Array.isArray(value)) return value.map((item) => replaceCmsUrls(item, pageUrl, siteUrl));
  if (typeof value === 'string') return isCmsUrl(value, siteUrl) ? `${pageUrl}${fragment(value)}` : value;
  if (typeof value !== 'object' || value === null) return value;
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    result[key] = replaceCmsUrls(item, pageUrl, siteUrl);
  }
  return result;
}

function isCmsUrl(value: string, siteUrl: string): boolean {
  if (!/^(?:https?:\/\/|\/)/.test(value)) return false;
  const parsed = new URL(value, siteUrl);
  if (parsed.origin !== new URL(siteUrl).origin) return false;
  const segment = normalizePath(parsed.pathname).split('/')[1] ?? '';
  return CMS_PATH_SEGMENTS.has(segment);
}

function fragment(value: string): string {
  const index = value.indexOf('#');
  return index === -1 ? '' : value.slice(index);
}

export interface BreadcrumbItem {
  readonly name: string;
  readonly path: string;
}

export interface InfoPageJsonLdInput {
  readonly name: string;
  readonly url: string;
  readonly description?: string | null;
}

function infoPageJsonLd(type: string, input: InfoPageJsonLdInput): JsonLdObject {
  const schema: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': type,
    name: input.name,
    url: input.url,
  };
  if (input.description !== undefined && input.description !== null && input.description !== '') {
    schema['description'] = input.description;
  }
  return schema;
}

/** Информационная страница сервиса (`/about`). */
export function aboutPageJsonLd(input: InfoPageJsonLdInput): JsonLdObject {
  return infoPageJsonLd('AboutPage', input);
}

/** Страница контактов: форма заявки и способы связи. */
export function contactPageJsonLd(input: InfoPageJsonLdInput): JsonLdObject {
  return infoPageJsonLd('ContactPage', input);
}

export function breadcrumbListJsonLd(items: readonly BreadcrumbItem[], siteUrl: string): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path, siteUrl),
    })),
  };
}

/** JSON-LD в `<script>`: экранируем `<`, чтобы данные CMS не закрыли тег. */
export function serializeJsonLd(schema: JsonLdObject): string {
  return JSON.stringify(schema).replace(/</g, '\\u003c');
}
