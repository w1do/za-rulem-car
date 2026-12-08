import type { APIRoute } from 'astro';
import { getSiteEnv } from '@/lib/env';
import { renderSitemapIndex, sitemapPageLocations } from '@/lib/sitemap';
import { loadSitemapEntries } from '@/lib/sitemap-source';

/** `/sitemap.xml` — индекс карты сайта: постоянный адрес для robots.txt и Вебмастера. */
export const GET: APIRoute = async () => {
  const env = getSiteEnv();
  const entries = await loadSitemapEntries(env.siteUrl);
  const locations = sitemapPageLocations(entries.length, env.siteUrl);

  return new Response(renderSitemapIndex(locations), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
