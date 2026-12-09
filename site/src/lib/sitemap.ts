import { blogPostPath, isBlogCategoryPage, isTrassyPost } from './blog';
import {
  findServiceCityEntry,
  isServiceCityIndexable,
  serviceCanonicalPath,
  serviceCatalog,
} from './catalog';
import { publicCitySlug, uniquePublicCitySlugs } from './cities';
import type { SiteContent } from './cms/content';
import { SERVICE_GROUPS } from './cms/collections';
import { readBoolean } from './cms/values';
import type { City, Page } from './cms/types';
import { fuelCardCanonicalPath, fuelPriceCanonicalPath, isFuelBrandHubIndexable } from './fuel';
import {
  isAzsKindIndexable,
  isBlogPostIndexable,
  isBlogCategoryIndexable,
  isBlogRoadPageIndexable,
  isChatIndexable,
  isCityDriversIndexable,
  isCityFuelPricesHubIndexable,
  isCityHubIndexable,
  isCityQueuesHubIndexable,
  isCityServicesHubIndexable,
  isCmsPageIndexable,
  isFuelCardPageIndexable,
  isFuelPricePageIndexable,
  isRoadPageIndexable,
  isServiceGroupIndexable,
} from './indexability';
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
 * Индексируемость решает `lib/indexability.ts`: адрес попадает в карту тогда и
 * только тогда, когда шапка страницы не ставит `noindex`. Комбинации шаблонов
 * (пары «услуга × город», хабы ветвей услуг, каталог исполнителей города, пары
 * «топливо/сеть × город») входят только те, что были на старом сайте
 * (`legacy-registry.json`) или у которых есть поштучная запись CMS
 * (`service-city`); остальные генерируемые комбинации остаются `noindex, follow`
 * и страницу отдают, но в карте их нет.
 * Городские варианты с canonical на хаб (`/{city}/queue`, `/{city}/calculator`)
 * и адреса из 301 (`/{city}/azs`, `/{city}/about`) сюда не добавляются.
 * Адрес, canonical которого ведёт на другую страницу (`/{city}/ceny-na-benzin/{brand}`
 * с `seo_canonical` на `/toplivnye-karty/{brand}`), в карту не входит: его роль —
 * навигация, а склейку дублей задаёт `<link rel="canonical">`.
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
    if (hub === routes.chat() && !isChatIndexable(chatEnabled)) continue;
    add(hub);
  }

  const citySlugs = uniquePublicCitySlugs(content.cities);
  const cities = new Map<string, City>();
  for (const city of content.cities) {
    const slug = publicCitySlug(city.slug);
    if (!cities.has(slug)) cities.set(slug, city);
  }
  const azsKinds = isAzsKindIndexable() ? AZS_KINDS : [];
  for (const slug of citySlugs) {
    const hub = cities.get(slug);
    if (hub !== undefined && isCityHubIndexable(hub)) add(routes.city(slug));
    // Городские разделы услуг, цен и очередей, хабы веток услуг и каталог
    // исполнителей отдаются для любого города CMS, но в карту идут только
    // адреса старого сайта (`legacy-registry.json`): у остальных городов
    // страница остаётся `noindex, follow` с canonical на себя.
    if (isCityServicesHubIndexable(slug)) add(routes.cityServices(slug));
    for (const group of SERVICE_GROUPS) {
      if (isServiceGroupIndexable(slug, group)) add(routes.cityServicesGroup(slug, group));
    }
    if (isCityDriversIndexable(slug)) add(routes.cityDrivers(slug));
    if (isCityFuelPricesHubIndexable(slug)) add(routes.cityFuelPrices(slug));
    if (isCityQueuesHubIndexable(slug)) add(routes.cityQueues(slug));
    if (isChatIndexable(chatEnabled)) {
      add(routes.chatVoditeley(slug));
      for (const fuel of CHAT_FUELS) add(routes.chatVoditeleyFuel(slug, fuel.slug));
    }
    for (const kind of azsKinds) add(routes.cityAzsKind(slug, kind.slug));
  }

  for (const fuel of content.fuelTypes) {
    for (const citySlug of citySlugs) {
      if (!isFuelPricePageIndexable(citySlug, { kind: 'fuel', entry: fuel })) continue;
      const path = routes.fuelPrices(citySlug, fuel.slug);
      if (fuelPriceCanonicalPath(citySlug, fuel) !== path) continue;
      add(path);
    }
  }

  for (const card of content.fuelCards) {
    const cardPath = routes.fuelCard(card.slug);
    if (isFuelCardPageIndexable(card) && fuelCardCanonicalPath(card) === cardPath) add(cardPath);
    if (isFuelBrandHubIndexable(card)) add(routes.cenyNaBenzinBrand(card.slug));
    for (const citySlug of citySlugs) {
      if (!isFuelPricePageIndexable(citySlug, { kind: 'brand', entry: card })) continue;
      const path = routes.fuelPrices(citySlug, card.slug);
      if (fuelPriceCanonicalPath(citySlug, card) !== path) continue;
      add(path);
    }
  }

  const roads = new Map(content.roads.map((road) => [road.slug, road]));
  for (const road of content.roads) {
    if (isRoadPageIndexable(road)) add(routes.route(road.slug));
  }

  for (const partner of content.partners) add(routes.partner(partner.slug));
  for (const item of content.cases) add(routes.caseEntry(item.slug));

  for (const question of content.faq) {
    if (readBoolean(question.values.is_published) === false) continue;
    add(routes.voprosyEntry(question.slug));
  }

  // Рубрики блога: `trassy` страницы-листинга не имеет, её посты идут страницами трасс.
  for (const category of content.categories) {
    if (!isBlogCategoryPage(category)) continue;
    if (!isBlogCategoryIndexable(category)) continue;
    add(routes.blogCategory(category.slug));
  }

  for (const post of content.posts) {
    if (isTrassyPost(post, content.categories)) {
      if (isBlogRoadPageIndexable(post, roads.get(post.slug) ?? null)) {
        add(routes.blogRoad(post.slug), post.published_at);
      }
      continue;
    }
    if (post.slug === 'trassy') continue;
    if (!isBlogPostIndexable(post)) continue;
    // Адрес статьи — рубричный; пост без рубрики остаётся на `/blog/{slug}`.
    add(blogPostPath(post, content.categories), post.published_at);
  }

  // Трасса без статьи блога: страница топлива на трассе всё равно отдаётся.
  for (const road of content.roads) {
    if (isBlogRoadPageIndexable(null, road)) add(routes.blogRoad(road.slug));
  }

  // Сателлиты «услуга × город»: только старые адреса и пары с записью CMS, кроме
  // закрытых `seo_noindex` и дублей с canonical на другую услугу
  // (`tehpomosch/podvoz-topliva` уступает `toplivo/podvoz-benzina`).
  for (const citySlug of citySlugs) {
    for (const { service, group } of serviceCatalog(content.services)) {
      const path = routes.serviceInCity(citySlug, group, service.slug);
      if (path !== serviceCanonicalPath(citySlug, group, service.slug)) continue;
      const entry = findServiceCityEntry(content.serviceCity, citySlug, service.slug);
      if (!isServiceCityIndexable(citySlug, service, entry)) continue;
      add(path);
    }
  }

  for (const page of pages) {
    if (!isCmsPageIndexable(page)) continue;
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
