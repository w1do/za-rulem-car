import { isTrassyPost, trassyCategoryIds } from './blog';
import { entryCitySlug, entryServiceSlug, serviceCanonicalPath, serviceGroup } from './catalog';
import { uniquePublicCitySlugs } from './cities';
import type { SiteContent } from './cms/content';
import { readBoolean } from './cms/values';
import type { Page } from './cms/types';
import { isFuelPriceBrandPageEnabled } from './fuel';
import { AZS_KINDS, CHAT_FUELS, EXISTING_HUB_ROUTES, routes } from './routes';
import { absoluteUrl, normalizePath } from './seo';

export const SITEMAP_PAGE_SIZE = 5000;

export interface SitemapEntry {
  readonly loc: string;
  readonly lastmod?: string;
}

export interface SitemapOptions {
  /** Чат водителей работает; `false` — закрытые чаты в карту не попадают (они в noindex). */
  readonly chatEnabled?: boolean;
}

function entry(path: string, siteUrl: string, lastmod?: string | null): SitemapEntry {
  return lastmod !== undefined && lastmod !== null ? { loc: absoluteUrl(path, siteUrl), lastmod } : { loc: absoluteUrl(path, siteUrl) };
}

/**
 * Живые адреса сайта: статические хабы плюс всё опубликованное в CMS.
 * `seo_noindex` и выключенные страницы цен в sitemap не попадают.
 * Городские варианты с canonical на хаб (`/{city}/queue`, `/{city}/calculator`)
 * и адреса из 301 (`/{city}/azs`, `/{city}/about`) сюда не добавляются.
 */
export function collectSitemapEntries(
  content: SiteContent,
  siteUrl: string,
  pages: readonly Page[] = [],
  options: SitemapOptions = {},
): readonly SitemapEntry[] {
  const paths = new Map<string, SitemapEntry>();
  const chatEnabled = options.chatEnabled ?? true;
  const add = (path: string, lastmod?: string | null): void => {
    const normalized = normalizePath(path);
    if (paths.has(normalized)) return;
    paths.set(normalized, entry(normalized, siteUrl, lastmod));
  };

  for (const hub of EXISTING_HUB_ROUTES) {
    if (!chatEnabled && hub === routes.chat()) continue;
    add(hub);
  }

  const citySlugs = uniquePublicCitySlugs(content.cities);
  for (const slug of citySlugs) {
    add(routes.city(slug));
    add(routes.cityServices(slug));
    add(routes.cityFuelPrices(slug));
    add(routes.cityQueues(slug));
    if (chatEnabled) {
      add(routes.chatVoditeley(slug));
      for (const fuel of CHAT_FUELS) add(routes.chatVoditeleyFuel(slug, fuel.slug));
    }
    for (const kind of AZS_KINDS) add(routes.cityAzsKind(slug, kind.slug));
  }

  const publishedCitySlugs = new Set(citySlugs);

  for (const fuel of content.fuelTypes) {
    for (const citySlug of citySlugs) add(routes.fuelPrices(citySlug, fuel.slug));
  }

  for (const card of content.fuelCards) {
    add(routes.fuelCard(card.slug));
    add(routes.cenyNaBenzinBrand(card.slug));
    if (!isFuelPriceBrandPageEnabled(card)) continue;
    for (const citySlug of citySlugs) add(routes.fuelPrices(citySlug, card.slug));
  }

  for (const road of content.roads) {
    add(routes.route(road.slug));
    add(routes.blogRoad(road.slug));
  }

  for (const partner of content.partners) add(routes.partner(partner.slug));
  for (const item of content.cases) add(routes.caseEntry(item.slug));

  for (const question of content.faq) {
    if (readBoolean(question.values.is_published) === false) continue;
    add(routes.voprosyEntry(question.slug));
  }

  const trassyIds = trassyCategoryIds(content.categories);
  for (const post of content.posts) {
    if (!post.is_index) continue;
    if (isTrassyPost(post, trassyIds)) {
      add(routes.blogRoad(post.slug), post.published_at);
      continue;
    }
    if (post.slug === 'trassy') continue;
    add(routes.blogPost(post.slug), post.published_at);
  }

  for (const page of content.serviceCity) {
    if (readBoolean(page.values.seo_noindex) === true) continue;
    const serviceSlug = entryServiceSlug(page);
    const citySlug = entryCitySlug(page);
    if (serviceSlug === null || citySlug === null) continue;
    if (!publishedCitySlugs.has(citySlug)) continue;
    const service = content.services.find((item) => item.slug === serviceSlug);
    const group = serviceGroup(service);
    if (group === null) continue;
    add(routes.cityServicesGroup(citySlug, group));
    const path = routes.serviceInCity(citySlug, group, serviceSlug);
    if (path !== serviceCanonicalPath(citySlug, group, serviceSlug)) continue;
    add(path);
  }

  for (const page of pages) {
    if (page.status !== 'published' || !page.is_index) continue;
    if (page.seo?.robots !== undefined && page.seo?.robots !== null && page.seo.robots.includes('noindex')) continue;
    // Адрес страницы задаёт маршрут сайта: `page.path` из CMS — её собственный (`/docs/about`).
    add(routes.cmsPage(page.slug), page.published_at);
  }

  return [...paths.values()];
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function splitSitemapPages<T>(items: readonly T[], pageSize = SITEMAP_PAGE_SIZE): readonly (readonly T[])[] {
  if (items.length === 0) return [];
  const pages: T[][] = [];
  for (let index = 0; index < items.length; index += pageSize) {
    pages.push(items.slice(index, index + pageSize));
  }
  return pages;
}

export function renderSitemapUrlset(entries: readonly SitemapEntry[]): string {
  const body = entries
    .map((item) => {
      const lastmod = item.lastmod === undefined ? '' : `<lastmod>${escapeXml(item.lastmod)}</lastmod>`;
      return `<url><loc>${escapeXml(item.loc)}</loc>${lastmod}</url>`;
    })
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`;
}

export function renderSitemapIndex(locations: readonly string[]): string {
  const body = locations.map((loc) => `<sitemap><loc>${escapeXml(loc)}</loc></sitemap>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</sitemapindex>`;
}

/** Ссылки индекса карты: `/sitemap-1.xml`, `/sitemap-2.xml`, … — по числу страниц адресов. */
export function sitemapPageLocations(entriesCount: number, siteUrl: string): readonly string[] {
  const pages = Math.max(1, Math.ceil(entriesCount / SITEMAP_PAGE_SIZE));
  return Array.from({ length: pages }, (_, index) => absoluteUrl(`/sitemap-${index + 1}.xml`, siteUrl));
}

/** robots.txt: карта сайта — индекс `/sitemap-index.xml`, как на живом za-rulem.org. */
export function renderRobots(siteUrl: string, noindex: boolean): string {
  return [
    'User-agent: *',
    noindex ? 'Disallow: /' : 'Allow: /',
    '',
    `Sitemap: ${absoluteUrl('/sitemap-index.xml', siteUrl)}`,
    '',
  ].join('\n');
}
