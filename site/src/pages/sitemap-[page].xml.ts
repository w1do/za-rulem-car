import type { APIRoute } from 'astro';
import { getSiteEnv } from '@/lib/env';
import { renderSitemapUrlset, splitSitemapPages } from '@/lib/sitemap';
import { loadSitemapEntries } from '@/lib/sitemap-source';

/** Страницы большого sitemap: `/sitemap-1.xml`, `/sitemap-2.xml`, … */
export const GET: APIRoute = async ({ params }) => {
  const raw = params['page'] ?? '';
  const pageNumber = Number.parseInt(raw.replace(/\.xml$/, ''), 10);
  if (!Number.isInteger(pageNumber) || pageNumber < 1) {
    return new Response('Not found', { status: 404 });
  }

  const env = getSiteEnv();
  const pages = splitSitemapPages(await loadSitemapEntries(env.siteUrl));
  const page = pages[pageNumber - 1];
  if (page === undefined) return new Response('Not found', { status: 404 });

  return new Response(renderSitemapUrlset(page), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
