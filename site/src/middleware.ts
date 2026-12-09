import { defineMiddleware } from 'astro:middleware';
import { getSiteEnv } from '@/lib/env';
import { canonicalRedirect, redirectLocation } from '@/lib/redirects';

/** Текстовые ответы, которые сжимаются: HTML страниц, разметка sitemap, JSON API. */
const COMPRESSIBLE = ['text/html', 'application/xml', 'text/xml', 'application/json'];

/**
 * Сжатие ответа gzip. Node-адаптер отдаёт сгенерированные страницы без
 * `Content-Encoding`, поэтому HTML главной (≈180 КБ) уезжает в браузер целиком
 * и задерживает первую отрисовку; прокси перед приложением в проде нет.
 */
function compressed(request: Request | undefined, response: Response): Response {
  if (request === undefined || request.method === 'HEAD') return response;
  if (response.status !== 200 || response.body === null) return response;
  if (response.headers.has('content-encoding')) return response;
  const type = response.headers.get('content-type') ?? '';
  if (!COMPRESSIBLE.some((value) => type.startsWith(value))) return response;
  if (!(request.headers.get('accept-encoding') ?? '').includes('gzip')) return response;

  const headers = new Headers(response.headers);
  headers.set('content-encoding', 'gzip');
  headers.set('vary', 'accept-encoding');
  headers.delete('content-length');
  return new Response(response.body.pipeThrough(new CompressionStream('gzip')), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Канонический адрес — без завершающего слэша (кроме `/`), плюс переносы
 * со старого сайта (`/route/{road}/{from}-{to}`, `/{city}/azs`, `/{city}/about`).
 * Всегда один 301: адрес со слэшем сразу уходит на конечную цель, query сохраняется.
 * `Location` — путь на сайте: внутренний хост запроса в него не попадает.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const location = canonicalRedirect(context.url);
  if (location !== null) return context.redirect(redirectLocation(location, getSiteEnv().siteUrl), 301);
  return compressed(context.request, await next());
});
