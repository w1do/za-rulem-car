/**
 * Индексируемость страниц — одно место решения для двух потребителей: шапка
 * ставит по нему `<meta name="robots">`, sitemap включает адрес тогда и только
 * тогда, когда страница не в noindex. Правила «услуга × город» и «бренд × город»
 * живут рядом со своими данными (`catalog.ts`, `fuel.ts`): здесь только
 * шаблоны, у которых признак раньше был размазан между страницей и картой.
 */
import type { FuelCardEntry, FuelTypeEntry, RoadEntry } from './cms/collections';
import type { Category, City, Page, Post } from './cms/types';
import { isBlogCategoryPage } from './blog';
import { readBoolean } from './cms/values';
import { isFuelBrandCityIndexable } from './fuel';
import legacyRegistry from './legacy-registry.json';
import { routes } from './routes';
import { normalizePath } from './seo';

/** Адреса старого сайта (`docs/seo/url-registry-full.csv`) в каноническом виде. */
const LEGACY_REGISTRY: ReadonlySet<string> = new Set<string>(legacyRegistry);

/**
 * Адрес был на старом сайте: только такие пары «топливо/сеть × город»
 * остаются в индексе. Реестр пополняется из выгрузки Вебмастера и sitemap
 * старого сайта скриптом `scripts/build-registry.ts`.
 */
export function isLegacyRegisteredPath(path: string): boolean {
  return LEGACY_REGISTRY.has(normalizePath(path));
}

/** `<meta name="robots">` закрытой страницы: из индекса выводим, ссылки обходим. */
export const NOINDEX_FOLLOW = 'noindex, follow';

/** robots из CMS содержит `noindex` — запись закрыта независимо от флагов публикации. */
export function hasNoindexRobots(robots: string | null | undefined): boolean {
  return typeof robots === 'string' && robots.toLowerCase().includes('noindex');
}

/** robots для шапки: закрытая страница получает `noindex, follow`, открытая — robots CMS. */
export function metaRobots(indexable: boolean, robots: string | null = null): string | null {
  return indexable ? robots : NOINDEX_FOLLOW;
}

/** `/{city}` — городской хаб: закрыть его может только robots города в CMS. */
export function isCityHubIndexable(city: City): boolean {
  return !hasNoindexRobots(city.seo?.robots);
}

/** `/{city}/azs/{kind}` — рейтинги АЗС в noindex: цифры меняются каждые полчаса. */
export function isAzsKindIndexable(): boolean {
  return false;
}

/**
 * `/{city}/services/{group}` — хаб ветки услуг: в индексе только адрес старого
 * сайта. У остальных городов хаб отдаётся, но остаётся `noindex, follow`.
 */
export function isServiceGroupIndexable(citySlug: string, group: string): boolean {
  return isLegacyRegisteredPath(routes.cityServicesGroup(citySlug, group));
}

/** `/{city}/drivers` — каталог исполнителей города: в индексе только старый адрес. */
export function isCityDriversIndexable(citySlug: string): boolean {
  return isLegacyRegisteredPath(routes.cityDrivers(citySlug));
}

/**
 * `/{city}/services` — хаб услуг города: в индексе только адрес старого сайта.
 * Записи CMS у хаба нет: услуги общие для всех городов, пары «услуга × город»
 * индексируются своим предикатом. У остальных городов хаб отдаётся с 200, но
 * остаётся `noindex, follow` и canonical на себя.
 */
export function isCityServicesHubIndexable(citySlug: string): boolean {
  return isLegacyRegisteredPath(routes.cityServices(citySlug));
}

/**
 * `/{city}/ceny-na-benzin` — сводка цен города: в индексе только адрес старого
 * сайта. Марки топлива и сети АЗС в CMS общие, поштучной записи у города нет.
 */
export function isCityFuelPricesHubIndexable(citySlug: string): boolean {
  return isLegacyRegisteredPath(routes.cityFuelPrices(citySlug));
}

/**
 * `/{city}/ochered-na-azs` — очереди города: в индексе только адрес старого
 * сайта. Данные приходят из реестра АЗС, записи CMS у страницы нет.
 * `/{city}/queue` сюда не относится: у него canonical на `/queue`, в карту он
 * не попадает вовсе.
 */
export function isCityQueuesHubIndexable(citySlug: string): boolean {
  return isLegacyRegisteredPath(routes.cityQueues(citySlug));
}

/** `/chat` и городские чаты индексируются, только пока работает сам чат. */
export function isChatIndexable(chatEnabled: boolean): boolean {
  return chatEnabled;
}

/** `/{city}/ceny-na-benzin/{slug}` — марка топлива (`fuel`) или сеть АЗС (`brand`). */
export function isFuelPricePageIndexable(
  citySlug: string,
  page:
    | { readonly kind: 'fuel'; readonly entry: FuelTypeEntry }
    | { readonly kind: 'brand'; readonly entry: FuelCardEntry },
): boolean {
  // Пары «топливо × город» и «сеть × город» не имеют поштучной записи в CMS:
  // карточка марки и карточка сети общие для всех городов. Поэтому признак
  // пары — её наличие в реестре старых адресов: тысячи сгенерированных
  // комбинаций, которых на старом сайте не было, остаются в `noindex, follow`.
  if (!isLegacyRegisteredPath(routes.fuelPrices(citySlug, page.entry.slug))) return false;
  return page.kind === 'fuel'
    ? readBoolean(page.entry.values.seo_noindex) !== true
    : isFuelBrandCityIndexable(page.entry);
}

/** `/toplivnye-karty/{brand}` — страница топливной карты, закрывается флагом записи. */
export function isFuelCardPageIndexable(card: FuelCardEntry): boolean {
  return readBoolean(card.values.seo_noindex) !== true;
}

/** `/route/{road}` — помощь на трассе; закрывается флагом `seo_noindex` записи. */
export function isRoadPageIndexable(road: RoadEntry): boolean {
  return readBoolean(road.values.seo_noindex) !== true;
}

/** `/blog/{slug}` — статья: флаг индексации CMS и robots записи. */
export function isBlogPostIndexable(post: Post): boolean {
  return post.is_index && !hasNoindexRobots(post.seo?.robots);
}

/**
 * `/blog/{category}` — страница рубрики: флаг индексации и robots категории.
 * Рубрика `trassy` страницы-листинга не имеет — её посты живут на страницах трасс.
 */
export function isBlogCategoryIndexable(category: Category): boolean {
  return isBlogCategoryPage(category) && category.is_index && !hasNoindexRobots(category.seo?.robots);
}

/** `/blog/trassy/{road}` — наличие топлива на трассе: и статья, и запись трассы. */
export function isBlogRoadPageIndexable(post: Post | null, road: RoadEntry | null): boolean {
  if (road !== null && !isRoadPageIndexable(road)) return false;
  return post === null || isBlogPostIndexable(post);
}

/** Информационная страница CMS: опубликована, открыта к индексации, robots без noindex. */
export function isCmsPageIndexable(page: Page): boolean {
  return page.status === 'published' && page.is_index && !hasNoindexRobots(page.seo?.robots);
}
