import type { APIRoute } from 'astro';
import { getSiteEnv } from '@/lib/env';
import { renderRobots } from '@/lib/sitemap';

export const GET: APIRoute = () => {
  const env = getSiteEnv();
  return new Response(renderRobots(env.siteUrl, env.siteNoindex), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
