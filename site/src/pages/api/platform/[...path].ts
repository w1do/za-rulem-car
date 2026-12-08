import type { APIRoute } from 'astro';
import { getSiteEnv } from '@/lib/env';
import { isAllowedPlatformRequest, normalizePlatformPath } from '@/lib/api/proxy';

/**
 * Same-origin прокси к нашему FastAPI для островов: cookie сессии остаётся
 * first-party, CORS не нужен. Проксируются только пути из белого списка.
 */

const MAX_BODY_BYTES = 64 * 1024;
const UPSTREAM_TIMEOUT_MS = 10_000;

function errorResponse(status: number, code: string, message: string): Response {
  return new Response(JSON.stringify({ error: { code, message, details: null } }), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function proxy(request: Request, rawPath: string | undefined, url: URL): Promise<Response> {
  const env = getSiteEnv();
  if (env.apiBaseUrl === null) {
    return errorResponse(503, 'not_configured', 'API_BASE_URL не задана — прокси выключен');
  }

  const path = normalizePlatformPath(`/${rawPath ?? ''}`);
  if (path === null || !isAllowedPlatformRequest(request.method, path)) {
    return errorResponse(404, 'not_found', 'Такого метода API на сайте нет');
  }

  const method = request.method.toUpperCase();
  let body: string | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    body = await request.text();
    if (body.length > MAX_BODY_BYTES) return errorResponse(413, 'payload_too_large', 'Тело запроса слишком большое');
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  const cookie = request.headers.get('cookie');
  if (cookie !== null) headers['Cookie'] = cookie;
  const contentType = request.headers.get('content-type');
  if (contentType !== null) headers['Content-Type'] = contentType;
  const idempotencyKey = request.headers.get('idempotency-key');
  if (idempotencyKey !== null) headers['Idempotency-Key'] = idempotencyKey;

  let upstream: Response;
  try {
    upstream = await fetch(`${env.apiBaseUrl}${path}${url.search}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    console.warn('[site] /api/platform: API недоступен —', error instanceof Error ? error.name : 'unknown');
    return errorResponse(502, 'upstream_unavailable', 'API недоступен, повторите позже');
  }

  const text = await upstream.text();
  const responseHeaders = new Headers();
  const upstreamType = upstream.headers.get('content-type');
  if (upstreamType !== null) responseHeaders.set('Content-Type', upstreamType);
  for (const item of upstream.headers.getSetCookie()) responseHeaders.append('Set-Cookie', item);
  return new Response(text === '' ? null : text, { status: upstream.status, headers: responseHeaders });
}

export const GET: APIRoute = async ({ request, params, url }) => proxy(request, params['path'], url);
export const POST: APIRoute = async ({ request, params, url }) => proxy(request, params['path'], url);
export const PATCH: APIRoute = async ({ request, params, url }) => proxy(request, params['path'], url);
export const DELETE: APIRoute = async ({ request, params, url }) => proxy(request, params['path'], url);
