import { mergeStaticCities } from '../cities-static';
import { readBoolean, readNumber, readText } from './values';
import { COLLECTIONS } from './collections';
import type { BooleanField, NumberField } from './collections';
import type {
  CaseEntry,
  FaqEntry,
  FaqItemEntry,
  FuelCardEntry,
  FuelTypeEntry,
  HomeSectionEntry,
  PartnerEntry,
  ReviewEntry,
  RoadEntry,
  ServiceCityEntry,
  ServiceEntry,
} from './collections';
import type { CmsClient } from './client';
import type { Category, City, Entry, FaqItemValues, Post } from './types';

export interface SiteContent {
  readonly services: readonly ServiceEntry[];
  readonly serviceCity: readonly ServiceCityEntry[];
  readonly fuelTypes: readonly FuelTypeEntry[];
  readonly fuelCards: readonly FuelCardEntry[];
  readonly roads: readonly RoadEntry[];
  readonly partners: readonly PartnerEntry[];
  readonly faq: readonly FaqEntry[];
  readonly faqItems: readonly FaqItemEntry[];
  readonly cases: readonly CaseEntry[];
  readonly reviews: readonly ReviewEntry[];
  readonly homeSections: readonly HomeSectionEntry[];
  readonly cities: readonly City[];
  readonly posts: readonly Post[];
  readonly categories: readonly Category[];
}

export interface MenuContent {
  readonly services: readonly ServiceEntry[];
  readonly fuelTypes: readonly FuelTypeEntry[];
  readonly fuelCards: readonly FuelCardEntry[];
  readonly cities: readonly City[];
  /** Свежие посты блога для карточки мега-меню; запрос тот же, что у листинга. */
  readonly posts: readonly Post[];
  /** Рубрики постов: по ним строится адрес статьи в карточке меню. */
  readonly categories: readonly Category[];
}

export function emptySiteContent(): SiteContent {
  return {
    services: [],
    serviceCity: [],
    fuelTypes: [],
    fuelCards: [],
    roads: [],
    partners: [],
    faq: [],
    faqItems: [],
    cases: [],
    reviews: [],
    homeSections: [],
    cities: [],
    posts: [],
    categories: [],
  };
}

/** Поля, по которым сортируются и фильтруются записи любой коллекции. */
interface SortableValues {
  readonly sort?: NumberField;
  readonly is_published?: BooleanField;
}

function sortValue(entry: { readonly values: SortableValues }): number {
  const sort = readNumber(entry.values.sort);
  return sort === null ? Number.MAX_SAFE_INTEGER : sort;
}

/** Порядковые записи CMS: сначала `sort`, затем название. Неопубликованное отбрасываем. */
export function sorted<TValues extends SortableValues>(
  entries: readonly Entry<TValues>[],
): readonly Entry<TValues>[] {
  return [...entries]
    .filter((entry) => readBoolean(entry.values.is_published) !== false)
    .sort((left, right) => sortValue(left) - sortValue(right) || left.title.localeCompare(right.title, 'ru'));
}

async function loadCollection<TValues extends SortableValues>(
  client: CmsClient,
  collection: string,
): Promise<readonly Entry<TValues>[]> {
  return sorted(await client.allEntries<TValues>(collection));
}

export async function loadServices(client: CmsClient): Promise<readonly ServiceEntry[]> {
  return loadCollection(client, COLLECTIONS.services);
}

export async function loadServiceCity(client: CmsClient): Promise<readonly ServiceCityEntry[]> {
  return loadCollection(client, COLLECTIONS.serviceCity);
}

export async function loadFuelTypes(client: CmsClient): Promise<readonly FuelTypeEntry[]> {
  return loadCollection(client, COLLECTIONS.fuelTypes);
}

export async function loadFuelCards(client: CmsClient): Promise<readonly FuelCardEntry[]> {
  return loadCollection(client, COLLECTIONS.fuelCards);
}

export async function loadRoads(client: CmsClient): Promise<readonly RoadEntry[]> {
  return loadCollection(client, COLLECTIONS.roads);
}

export async function loadPartners(client: CmsClient): Promise<readonly PartnerEntry[]> {
  return loadCollection(client, COLLECTIONS.partners);
}

export async function loadFaq(client: CmsClient): Promise<readonly FaqEntry[]> {
  return loadCollection(client, COLLECTIONS.faq);
}

let faqItemsUnavailable = false;

/**
 * Вопросы коллекции `faq-items`. Коллекция новая: в CMS её может ещё не быть,
 * поэтому недоступность не роняет страницы, а даёт пустой набор — компонент
 * FAQ покажет пустое состояние. Предупреждение пишем один раз на процесс,
 * чтобы отсутствующая коллекция не засоряла лог каждого запроса.
 */
export async function loadFaqItems(client: CmsClient): Promise<readonly FaqItemEntry[]> {
  try {
    return await loadCollection<FaqItemValues>(client, COLLECTIONS.faqItems);
  } catch (error) {
    if (!faqItemsUnavailable) {
      faqItemsUnavailable = true;
      console.warn(
        '[site] коллекция faq-items недоступна —',
        error instanceof Error ? error.message : error,
      );
    }
    return [];
  }
}

export async function loadCases(client: CmsClient): Promise<readonly CaseEntry[]> {
  return loadCollection(client, COLLECTIONS.cases);
}

export async function loadReviews(client: CmsClient): Promise<readonly ReviewEntry[]> {
  return loadCollection(client, COLLECTIONS.reviews);
}

export async function loadHomeSections(client: CmsClient): Promise<readonly HomeSectionEntry[]> {
  return loadCollection(client, COLLECTIONS.homeSections);
}

function sortCities(cities: readonly City[]): readonly City[] {
  return [...cities].sort(
    (left, right) => (right.population ?? 0) - (left.population ?? 0) || left.name.localeCompare(right.name, 'ru'),
  );
}

/**
 * Города сайта: справочник CMS плюс статические города, которых в нём нет
 * (Крым). Через эту функцию города читают меню, городские страницы и sitemap,
 * поэтому список в них один и тот же.
 */
export async function loadCities(client: CmsClient): Promise<readonly City[]> {
  return mergeStaticCities(await client.cities());
}

export async function loadMenuContent(client: CmsClient): Promise<MenuContent> {
  const [services, fuelTypes, fuelCards, cities, posts, categories] = await Promise.all([
    loadServices(client),
    loadFuelTypes(client),
    loadFuelCards(client),
    loadCities(client),
    client.posts(),
    client.categories(),
  ]);
  return { services, fuelTypes, fuelCards, cities: sortCities(cities), posts: posts.data, categories };
}

/** Полный срез опубликованного контента для страниц и sitemap. */
export async function loadSiteContent(client: CmsClient): Promise<SiteContent> {
  const [
    services,
    serviceCity,
    fuelTypes,
    fuelCards,
    roads,
    partners,
    faq,
    faqItems,
    cases,
    reviews,
    homeSections,
    cities,
    postsResponse,
    categories,
  ] = await Promise.all([
      loadServices(client),
      loadServiceCity(client),
      loadFuelTypes(client),
      loadFuelCards(client),
      loadRoads(client),
      loadPartners(client),
      loadFaq(client),
      loadFaqItems(client),
      loadCases(client),
      loadReviews(client),
      loadHomeSections(client),
      loadCities(client),
      client.posts(),
      client.categories(),
    ]);

  return {
    services,
    serviceCity,
    fuelTypes,
    fuelCards,
    roads,
    partners,
    faq,
    faqItems,
    cases,
    reviews,
    homeSections,
    cities: sortCities(cities),
    posts: postsResponse.data,
    categories,
  };
}

export function cityLabel(city: City): string {
  return readText(city.name) ?? city.slug;
}

export function postTitle(post: Post): string {
  return readText(post.title) ?? post.slug;
}
