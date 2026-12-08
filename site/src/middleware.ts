import { defineMiddleware } from 'astro:middleware';
import { getSiteEnv } from '@/lib/env';
import { canonicalRedirect, redirectLocation } from '@/lib/redirects';

/**
 * Канонический адрес — без завершающего слэша (кроме `/`), плюс переносы
 * со старого сайта (`/route/{road}/{from}-{to}`, `/{city}/azs`, `/{city}/about`).
 * Всегда один 301: адрес со слэшем сразу уходит на конечную цель, query сохраняется.
 * `Location` — путь на сайте: внутренний хост запроса в него не попадает.
 */
export const onRequest = defineMiddleware((context, next) => {
  const location = canonicalRedirect(context.url);
  if (location !== null) return context.redirect(redirectLocation(location, getSiteEnv().siteUrl), 301);
  return next();
});
