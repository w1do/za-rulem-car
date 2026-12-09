import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import reactRenderer from '@astrojs/react/server.js';

export interface PageFetch {
  (input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface RenderOptions {
  readonly url: string;
  readonly fetch: PageFetch;
  readonly cookie?: string;
  readonly params?: Readonly<Record<string, string>>;
  readonly apiBaseUrl?: string;
  readonly cmsBaseUrl?: string;
  /** `Astro.locals`: в контейнере middleware не выполняется, город приходит отсюда. */
  readonly locals?: Record<string, unknown>;
}

/** Рендер SSR-страницы в Astro-контейнере с подменённым fetch (без сети). */
export async function renderPage(
  Component: Parameters<AstroContainer['renderToString']>[0],
  options: RenderOptions,
): Promise<string> {
  process.env['API_BASE_URL'] = options.apiBaseUrl ?? 'http://api.test';
  if (options.cmsBaseUrl === undefined) {
    delete process.env['CMS_BASE_URL'];
    delete process.env['CMS_API_KEY'];
  } else {
    process.env['CMS_BASE_URL'] = options.cmsBaseUrl;
    process.env['CMS_API_KEY'] = 'test-key';
  }
  globalThis.fetch = options.fetch as typeof fetch;

  const container = await AstroContainer.create();
  container.addServerRenderer({ renderer: reactRenderer });
  const headers = options.cookie === undefined ? undefined : { cookie: options.cookie };
  const renderOptions = {
    request: new Request(options.url, headers === undefined ? undefined : { headers }),
    ...(options.params === undefined ? {} : { params: options.params }),
    ...(options.locals === undefined ? {} : { locals: options.locals }),
  } as unknown as Parameters<typeof container.renderToString>[1];
  return container.renderToString(Component, renderOptions);
}

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

export function apiError(status: number, code: string, message: string, details: unknown = null): Response {
  return json({ error: { code, message, details } }, status);
}

/** Маршрутизация подменённого fetch по пути: точный путь или префикс с `*`. */
export function routeFetch(routes: Readonly<Record<string, (url: URL, init?: RequestInit) => Response>>): PageFetch {
  return async (input, init) => {
    const url = new URL(String(input));
    const exact = routes[url.pathname];
    if (exact !== undefined) return exact(url, init);
    for (const [pattern, handler] of Object.entries(routes)) {
      if (pattern.endsWith('*') && url.pathname.startsWith(pattern.slice(0, -1))) return handler(url, init);
    }
    return apiError(404, 'not_found', `Нет мока для ${url.pathname}`);
  };
}

export const CITY_FIXTURE = {
  id: 1,
  name: 'Москва',
  slug: 'moscow',
  region_name: 'Москва',
  federal_district: 'Центральный',
  population: 13_000_000,
  latitude: '55.7558',
  longitude: '37.6173',
  path: null,
  url: null,
  seo: null,
} as const;

export const META_FIXTURE = {
  service_types: [
    { value: 'fuel_delivery', label: 'Доставка топлива' },
    { value: 'tech_help', label: 'Техпомощь на дороге' },
  ],
  urgency_levels: [
    { value: 'standard', label: 'Обычная', amount_minor: 0 },
    { value: 'urgent', label: 'Срочная', amount_minor: 50000 },
  ],
  cities: [
    { value: 'Москва', label: 'Москва' },
    { value: 'Казань', label: 'Казань' },
  ],
} as const;

export const EXECUTOR_FIXTURE = {
  id: 2,
  display_name: 'Топливо 24',
  city: 'Москва',
  service_types: ['fuel_delivery', 'tech_help'],
  rating: 4.8,
  reviews_count: 12,
  deals_count: 1,
  is_available: true,
  distance_km: null,
} as const;

export const PROFILE_FIXTURE = {
  user_id: 10,
  company_name: 'Топливо 24',
  city: 'Москва',
  description: 'Доставка топлива и техпомощь',
  service_types: ['fuel_delivery'],
  base_lat: 55.755,
  base_lon: 37.62,
  radius_km: 80,
  is_available: true,
  rating: 4.8,
  reviews_count: 12,
  phone: '+7 999 000-11-22',
  verification_status: 'approved',
  verification_reason: null,
  verified_at: '2026-12-01T10:00:00Z',
  documents_count: 1,
} as const;
