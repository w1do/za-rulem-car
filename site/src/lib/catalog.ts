import { CitySlugError, publicCitySlug } from './cities';
import { SERVICE_GROUPS } from './cms/collections';
import type { FaqEntry, ServiceCityEntry, ServiceEntry, ServiceGroup } from './cms/collections';
import { readSlugList, readText } from './cms/values';
import type { City } from './cms/types';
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
