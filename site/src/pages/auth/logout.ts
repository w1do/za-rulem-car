import type { APIRoute } from 'astro';
import { getServerApi, sessionTokenFrom } from '@/lib/api/server';
import { getSiteEnv } from '@/lib/env';

/** Выход: отзываем сессию в API (если получится) и всегда чистим cookie сайта. */
export const POST: APIRoute = async ({ cookies }) => {
  const token = sessionTokenFrom(cookies);
  if (token !== null) {
    try {
      await getServerApi(token).logout();
    } catch (error) {
      console.warn('[site] logout: API не ответил —', error instanceof Error ? error.name : 'unknown');
    }
  }
  cookies.delete(getSiteEnv().apiSessionCookie, { path: '/' });
  cookies.delete('zr_next', { path: '/' });
  return new Response(null, { status: 303, headers: { Location: '/' } });
};
