import type { CmsClient } from './client';
import type {
  CaseEntry,
  FaqEntry,
  FaqItemEntry,
  FuelCardEntry,
  FuelTypeEntry,
  PartnerEntry,
  ReviewEntry,
  RoadEntry,
  ServiceCityEntry,
  ServiceEntry,
} from './collections';
import {
  loadCases,
  loadCities,
  loadFaq,
  loadFaqItems,
  loadFuelCards,
  loadFuelTypes,
  loadPartners,
  loadRoads,
  loadReviews,
  loadServiceCity,
  loadServices,
} from './content';
import { getCmsClient } from './index';
import type { Category, City, CursorMeta, Envelope, Post } from './types';
import { isBlogCategoryPage, isPostInCategory } from '../blog';

/**
 * Данные страниц — опубликованный срез CMS. Черновики публичный API не отдаёт,
 * поэтому пустые коллекции и недоступность CMS дают пустой хаб или 404 на записи,
 * а не 500 на странице.
 */
async function loadPageData<T>(
  label: string,
  load: (client: CmsClient) => Promise<T>,
  fallback: T,
): Promise<T> {
  try {
    return await load(getCmsClient());
  } catch (error) {
    console.warn(`[site] ${label}: данные CMS недоступны —`, error instanceof Error ? error.message : error);
    return fallback;
  }
}

export interface CityHubData {
  readonly cities: readonly City[];
  readonly services: readonly ServiceEntry[];
  readonly serviceCity: readonly ServiceCityEntry[];
}

export function loadCityHubData(): Promise<CityHubData> {
  return loadPageData<CityHubData>(
    'город',
    async (client) => {
      const [cities, services, serviceCity] = await Promise.all([
        loadCities(client),
        loadServices(client),
        loadServiceCity(client),
      ]);
      return { cities, services, serviceCity };
    },
    { cities: [], services: [], serviceCity: [] },
  );
}

export interface ServicePageData extends CityHubData {
  readonly faq: readonly FaqEntry[];
  readonly reviews: readonly ReviewEntry[];
  readonly posts: readonly Post[];
  readonly categories: readonly Category[];
}

export function loadServicePageData(): Promise<ServicePageData> {
  return loadPageData<ServicePageData>(
    'услуга в городе',
    async (client) => {
      const [cities, services, serviceCity, faq, reviews, posts, categories] = await Promise.all([
        loadCities(client),
        loadServices(client),
        loadServiceCity(client),
        loadFaq(client),
        loadReviews(client),
        client.posts(),
        client.categories(),
      ]);
      return { cities, services, serviceCity, faq, reviews, posts: posts.data, categories };
    },
    { cities: [], services: [], serviceCity: [], faq: [], reviews: [], posts: [], categories: [] },
  );
}

export interface FuelPricesData {
  readonly cities: readonly City[];
  readonly fuelTypes: readonly FuelTypeEntry[];
  readonly fuelCards: readonly FuelCardEntry[];
}

export function loadFuelPricesData(): Promise<FuelPricesData> {
  return loadPageData<FuelPricesData>(
    'цены на бензин',
    async (client) => {
      const [cities, fuelTypes, fuelCards] = await Promise.all([
        loadCities(client),
        loadFuelTypes(client),
        loadFuelCards(client),
      ]);
      return { cities, fuelTypes, fuelCards };
    },
    { cities: [], fuelTypes: [], fuelCards: [] },
  );
}

export interface FuelCardsData {
  readonly fuelCards: readonly FuelCardEntry[];
  readonly partners: readonly PartnerEntry[];
}

export function loadFuelCardsData(): Promise<FuelCardsData> {
  return loadPageData<FuelCardsData>(
    'топливные карты',
    async (client) => {
      const [fuelCards, partners] = await Promise.all([loadFuelCards(client), loadPartners(client)]);
      return { fuelCards, partners };
    },
    { fuelCards: [], partners: [] },
  );
}

export interface BlogListData {
  readonly posts: Envelope<readonly Post[], CursorMeta>;
  readonly categories: readonly Category[];
}

export function loadBlogListData(cursor: string | null): Promise<BlogListData> {
  return loadPageData<BlogListData>(
    'блог',
    async (client) => {
      const [posts, categories] = await Promise.all([
        client.posts(cursor === null ? {} : { cursor }),
        client.categories(),
      ]);
      return { posts, categories };
    },
    { posts: { data: [] }, categories: [] },
  );
}

export interface BlogEntryData {
  readonly post: Post | null;
  readonly categories: readonly Category[];
}

export function loadBlogEntryData(slug: string): Promise<BlogEntryData> {
  return loadPageData<BlogEntryData>(
    'статья',
    async (client) => {
      const [post, categories] = await Promise.all([client.post(slug), client.categories()]);
      return { post, categories };
    },
    { post: null, categories: [] },
  );
}

export interface BlogSegmentData {
  readonly categories: readonly Category[];
  /** Сегмент совпал с рубрикой, у которой есть страница-листинг. */
  readonly category: Category | null;
  /** Пост по слагу; читается только когда сегмент не рубрика. */
  readonly post: Post | null;
  /** Посты рубрики для листинга. */
  readonly posts: readonly Post[];
}

/**
 * `/blog/{segment}`: сначала известная рубрика, затем пост. CMS фильтрует
 * посты по категории сама, но принадлежность проверяем и здесь: листинг
 * не должен показывать чужой пост, если фильтр не сработал.
 */
export function loadBlogSegmentData(segment: string): Promise<BlogSegmentData> {
  return loadPageData<BlogSegmentData>(
    'блог',
    async (client) => {
      const categories = await client.categories();
      const category =
        categories.find((entry) => entry.slug === segment && isBlogCategoryPage(entry)) ?? null;
      if (category === null) {
        const post = await client.post(segment).catch(() => null);
        return { categories, category: null, post, posts: [] };
      }
      const posts = await client.posts({ category: category.id });
      return {
        categories,
        category,
        post: null,
        posts: posts.data.filter((post) => isPostInCategory(post, category)),
      };
    },
    { categories: [], category: null, post: null, posts: [] },
  );
}

export interface TrassyPageData {
  readonly post: Post | null;
  readonly roads: readonly RoadEntry[];
  readonly categories: readonly Category[];
}

export function loadTrassyPageData(roadSlug: string): Promise<TrassyPageData> {
  return loadPageData<TrassyPageData>(
    'трасса',
    async (client) => {
      const [roads, categories, post] = await Promise.all([
        loadRoads(client),
        client.categories(),
        client.post(roadSlug).catch(() => null),
      ]);
      return { post, roads, categories };
    },
    { post: null, roads: [], categories: [] },
  );
}

export interface RoadHubData {
  readonly roads: readonly RoadEntry[];
}

export function loadRoadHubData(): Promise<RoadHubData> {
  return loadPageData<RoadHubData>('трассы', (client) => loadRoads(client).then((roads) => ({ roads })), {
    roads: [],
  });
}

export interface RoadPageData {
  readonly roads: readonly RoadEntry[];
  readonly cities: readonly City[];
  readonly fuelCards: readonly FuelCardEntry[];
}

export function loadRoadPageData(): Promise<RoadPageData> {
  return loadPageData<RoadPageData>(
    'трасса',
    async (client) => {
      const [roads, cities, fuelCards] = await Promise.all([
        loadRoads(client),
        loadCities(client),
        loadFuelCards(client),
      ]);
      return { roads, cities, fuelCards };
    },
    { roads: [], cities: [], fuelCards: [] },
  );
}

export interface FaqHubData {
  readonly faq: readonly FaqEntry[];
}

export function loadFaqHubData(): Promise<FaqHubData> {
  return loadPageData<FaqHubData>('вопросы', (client) => loadFaq(client).then((faq) => ({ faq })), {
    faq: [],
  });
}

export interface FaqItemsData {
  readonly faqItems: readonly FaqItemEntry[];
}

/**
 * Вопросы коллекции `faq-items` для боевых страниц. Отсутствующая или пустая
 * коллекция даёт пустой набор: компонент FAQ добирает вопросы старого источника.
 */
export function loadFaqItemsData(): Promise<FaqItemsData> {
  return loadPageData<FaqItemsData>(
    'вопросы faq-items',
    (client) => loadFaqItems(client).then((faqItems) => ({ faqItems })),
    { faqItems: [] },
  );
}

export interface FaqEntryData {
  readonly faq: readonly FaqEntry[];
  readonly cities: readonly City[];
  readonly services: readonly ServiceEntry[];
}

export function loadFaqEntryData(): Promise<FaqEntryData> {
  return loadPageData<FaqEntryData>(
    'вопрос',
    async (client) => {
      const [faq, cities, services] = await Promise.all([
        loadFaq(client),
        loadCities(client),
        loadServices(client),
      ]);
      return { faq, cities, services };
    },
    { faq: [], cities: [], services: [] },
  );
}

export interface CitiesData {
  readonly cities: readonly City[];
}

export function loadCitiesData(): Promise<CitiesData> {
  return loadPageData<CitiesData>('города', (client) => loadCities(client).then((cities) => ({ cities })), {
    cities: [],
  });
}

export interface PartnersData {
  readonly partners: readonly PartnerEntry[];
  readonly cities: readonly City[];
  readonly services: readonly ServiceEntry[];
}

export function loadPartnersData(): Promise<PartnersData> {
  return loadPageData<PartnersData>(
    'партнёры',
    async (client) => {
      const [partners, cities, services] = await Promise.all([
        loadPartners(client),
        loadCities(client),
        loadServices(client),
      ]);
      return { partners, cities, services };
    },
    { partners: [], cities: [], services: [] },
  );
}

export interface CasePageData {
  readonly cases: readonly CaseEntry[];
  readonly cities: readonly City[];
  readonly services: readonly ServiceEntry[];
  readonly reviews: readonly ReviewEntry[];
}

export function loadCasePageData(): Promise<CasePageData> {
  return loadPageData<CasePageData>(
    'кейс',
    async (client) => {
      const [cases, cities, services, reviews] = await Promise.all([
        loadCases(client),
        loadCities(client),
        loadServices(client),
        loadReviews(client),
      ]);
      return { cases, cities, services, reviews };
    },
    { cases: [], cities: [], services: [], reviews: [] },
  );
}
