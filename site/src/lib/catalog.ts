import { CitySlugError, largestCitySlugs, publicCitySlug } from './cities';
import { SERVICE_GROUPS } from './cms/collections';
import type { FaqEntry, ServiceCityEntry, ServiceEntry, ServiceGroup } from './cms/collections';
import { readBoolean, readSlugList, readText } from './cms/values';
import type { City } from './cms/types';
import { isLegacyRegisteredPath } from './indexability';
import { routes } from './routes';

/**
 * Связи «услуга × город» по docs/seo/content-plan.md §2.2:
 * slug записи `service-city` = `{публичный slug города}-{slug услуги}`.
 */

export function findCityByPublicSlug(cities: readonly City[], slug: string): City | null {
  for (const city of cities) {
    let citySlug: string;
    try {
      citySlug = publicCitySlug(city.slug);
    } catch (error) {
      if (!(error instanceof CitySlugError)) throw error;
      continue;
    }
    if (citySlug === slug) return city;
  }
  return null;
}

export function serviceCityEntrySlug(citySlug: string, serviceSlug: string): string {
  return `${citySlug}-${serviceSlug}`;
}

export function entryServiceSlug(entry: ServiceCityEntry): string | null {
  return readSlugList(entry.values.service)[0] ?? null;
}

export function entryCitySlug(entry: ServiceCityEntry): string | null {
  return readSlugList(entry.values.city)[0] ?? null;
}

/** Ветка услуги из `services.parent_slug`; неизвестная ветка — `null`. */
export function serviceGroup(service: ServiceEntry | undefined): ServiceGroup | null {
  if (service === undefined) return null;
  const parent = readText(service.values.parent_slug);
  if (parent === null) return null;
  return SERVICE_GROUPS.find((item) => item === parent) ?? null;
}

/** Запись `service-city` по slug `{city}-{service}`; связи в values должны совпадать. */
export function findServiceCityEntry(
  entries: readonly ServiceCityEntry[],
  citySlug: string,
  serviceSlug: string,
): ServiceCityEntry | null {
  const expected = serviceCityEntrySlug(citySlug, serviceSlug);
  const entry = entries.find((item) => item.slug === expected);
  if (entry === undefined) return null;
  if (entryServiceSlug(entry) !== serviceSlug) return null;
  if (entryCitySlug(entry) !== citySlug) return null;
  return entry;
}

export interface ServiceCityLink {
  readonly entry: ServiceCityEntry;
  readonly service: ServiceEntry;
  readonly group: ServiceGroup;
}

export function servicesInCity(
  entries: readonly ServiceCityEntry[],
  services: readonly ServiceEntry[],
  citySlug: string,
  group?: ServiceGroup,
): readonly ServiceCityLink[] {
  const links: ServiceCityLink[] = [];
  for (const entry of entries) {
    if (entryCitySlug(entry) !== citySlug) continue;
    const serviceSlug = entryServiceSlug(entry);
    if (serviceSlug === null) continue;
    const service = services.find((item) => item.slug === serviceSlug);
    const entryGroup = serviceGroup(service);
    if (service === undefined || entryGroup === null) continue;
    if (group !== undefined && entryGroup !== group) continue;
    links.push({ entry, service, group: entryGroup });
  }
  return links;
}

/** Города, где опубликована та же услуга: перелинковка «в других городах». */
export function serviceCities(
  entries: readonly ServiceCityEntry[],
  serviceSlug: string,
  excludeCitySlug: string | null = null,
): readonly string[] {
  const slugs: string[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    if (entryServiceSlug(entry) !== serviceSlug) continue;
    const citySlug = entryCitySlug(entry);
    if (citySlug === null || citySlug === excludeCitySlug || seen.has(citySlug)) continue;
    seen.add(citySlug);
    slugs.push(citySlug);
  }
  return slugs;
}

export interface ServicePageRef {
  readonly service: ServiceEntry;
  /** Запись `service-city`; `null` — данных по городу ещё нет, страница-заглушка. */
  readonly entry: ServiceCityEntry | null;
}

/**
 * Резолв `/{city}/services/{group}/{service}`: услуга из справочника плюс
 * необязательная городская запись. Неизвестная услуга или чужая ветка — `null` (404).
 */
export function resolveServicePage(
  services: readonly ServiceEntry[],
  serviceCity: readonly ServiceCityEntry[],
  citySlug: string,
  group: ServiceGroup,
  serviceSlug: string,
): ServicePageRef | null {
  const service = services.find((item) => item.slug === serviceSlug);
  if (service === undefined || serviceGroup(service) !== group) return null;
  return { service, entry: findServiceCityEntry(serviceCity, citySlug, serviceSlug) };
}

export interface ServiceCatalogItem {
  readonly service: ServiceEntry;
  readonly group: ServiceGroup;
}

/** Услуги справочника с известной веткой: только они открываются как страница услуги. */
export function serviceCatalog(services: readonly ServiceEntry[]): readonly ServiceCatalogItem[] {
  const items: ServiceCatalogItem[] = [];
  for (const service of services) {
    const group = serviceGroup(service);
    if (group === null) continue;
    items.push({ service, group });
  }
  return items;
}

export interface CityServiceItem {
  readonly service: ServiceEntry;
  readonly group: ServiceGroup;
  /** Городская запись; `null` — услуга из общего списка, без регионального контента. */
  readonly entry: ServiceCityEntry | null;
  readonly href: string;
}

export interface CityServiceList {
  /** У города нет записей `service-city` — показан общий справочник услуг. */
  readonly fallback: boolean;
  readonly items: readonly CityServiceItem[];
}

/**
 * Услуги хаба города: связи `service-city`, а если у города их нет — общий
 * справочник `services` с адресами `/{city}/services/{group}/{service}`.
 * Пустой справочник тоже даёт пустой список: контент не выдумывается.
 */
export function cityServiceList(
  entries: readonly ServiceCityEntry[],
  services: readonly ServiceEntry[],
  citySlug: string,
): CityServiceList {
  const hasCityEntries = entries.some((entry) => entryCitySlug(entry) === citySlug);
  if (hasCityEntries) {
    return {
      fallback: false,
      items: servicesInCity(entries, services, citySlug).map((link) => ({
        service: link.service,
        group: link.group,
        entry: link.entry,
        href: routes.serviceInCity(citySlug, link.group, link.service.slug),
      })),
    };
  }
  return {
    fallback: true,
    items: serviceCatalog(services).map((item) => ({
      service: item.service,
      group: item.group,
      entry: null,
      href: routes.serviceInCity(citySlug, item.group, item.service.slug),
    })),
  };
}

/** Остальные услуги города: перелинковка блока «другие услуги в городе». */
export function otherServicePages(
  services: readonly ServiceEntry[],
  currentServiceSlug: string,
): readonly ServiceCatalogItem[] {
  return serviceCatalog(services).filter((item) => item.service.slug !== currentServiceSlug);
}

/** Текст карточки услуги: без него страница была бы заглушкой. */
export function hasServiceContent(service: ServiceEntry): boolean {
  return readText(service.values.body) !== null || readText(service.values.description) !== null;
}

function hasServiceCityContent(entry: ServiceCityEntry): boolean {
  return readText(entry.values.body) !== null || readText(entry.values.intro) !== null;
}

/**
 * Пара «услуга × город» индексируется, только если адрес был на старом сайте
 * (`legacy-registry.json`) или у пары есть городская запись CMS; вдобавок нужен
 * текст карточки и открытая запись (не `seo_noindex`). Остальные комбинации
 * каталога страницу отдают, но в `noindex, follow` и не в карту.
 * Несуществующих пар здесь нет: неизвестный город или услуга дают 404.
 */
export function isServiceCityIndexable(
  citySlug: string,
  service: ServiceEntry,
  entry: ServiceCityEntry | null,
): boolean {
  if (entry !== null && readBoolean(entry.values.seo_noindex) === true) return false;
  if (!hasServiceContent(service) && (entry === null || !hasServiceCityContent(entry))) return false;
  if (entry !== null) return true;
  const group = serviceGroup(service);
  if (group === null) return false;
  return isLegacyRegisteredPath(routes.serviceInCity(citySlug, group, service.slug));
}

/** Соседние города для блока «услуга в других городах»: связи, города с записью, затем крупные. */
export function serviceNeighbourCities(
  cities: readonly City[],
  entries: readonly ServiceCityEntry[],
  serviceSlug: string,
  currentCitySlug: string,
  entry: ServiceCityEntry | null,
  limit = 12,
): readonly string[] {
  const seen = new Set<string>([currentCitySlug]);
  const slugs: string[] = [];
  const push = (slug: string): void => {
    if (seen.has(slug)) return;
    seen.add(slug);
    slugs.push(slug);
  };

  if (entry !== null) {
    for (const slug of readSlugList(entry.values.related_cities)) push(slug);
  }
  for (const slug of serviceCities(entries, serviceSlug, currentCitySlug)) push(slug);
  for (const slug of largestCitySlugs(cities, limit * 2)) {
    if (slugs.length >= limit) break;
    push(slug);
  }
  return slugs.slice(0, limit);
}

/** FAQ услуги: связи справочника `services` и городской записи `service-city`. */
export function serviceFaqRefs(
  service: ServiceEntry,
  entry: ServiceCityEntry | null,
): readonly string[] {
  return [
    ...readSlugList(service.values.faq_refs),
    ...(entry === null ? [] : readSlugList(entry.values.faq)),
  ];
}

export function resolveFaq(faq: readonly FaqEntry[], refs: readonly string[]): readonly FaqEntry[] {
  const bySlug = new Map<string, FaqEntry>(faq.map((entry) => [entry.slug, entry]));
  const resolved: FaqEntry[] = [];
  for (const ref of refs) {
    const entry = bySlug.get(ref);
    if (entry === undefined || resolved.includes(entry)) continue;
    resolved.push(entry);
  }
  return resolved;
}

/**
 * Вопросы страницы «услуга × город»: связи карточки и городской записи, затем
 * вопросы, привязанные к услуге полем `faq.services`. Больше `limit` не берём.
 */
export function resolveServiceFaq(
  faq: readonly FaqEntry[],
  service: ServiceEntry,
  entry: ServiceCityEntry | null,
  limit = 5,
): readonly FaqEntry[] {
  const items = [...resolveFaq(faq, serviceFaqRefs(service, entry))];
  for (const item of faq) {
    if (items.length >= limit) break;
    if (items.includes(item)) continue;
    if (!readSlugList(item.values.services).includes(service.slug)) continue;
    items.push(item);
  }
  return items.slice(0, limit);
}

interface DuplicateServiceTarget {
  readonly group: ServiceGroup;
  readonly service: string;
}

/** Дубль интента: `tehpomosch/podvoz-topliva` уступает `toplivo/podvoz-benzina`. */
const DUPLICATE_SERVICE_PAGES: Readonly<Record<string, DuplicateServiceTarget>> = {
  'tehpomosch/podvoz-topliva': { group: 'toplivo', service: 'podvoz-benzina' },
};

/** Canonical страницы услуги в городе: адрес основной страницы для дублей. */
export function serviceCanonicalPath(citySlug: string, group: ServiceGroup, serviceSlug: string): string {
  const target = DUPLICATE_SERVICE_PAGES[`${group}/${serviceSlug}`];
  if (target === undefined) return routes.serviceInCity(citySlug, group, serviceSlug);
  return routes.serviceInCity(citySlug, target.group, target.service);
}
