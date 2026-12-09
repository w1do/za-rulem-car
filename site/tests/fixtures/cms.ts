import type {
  CaseEntry,
  FaqEntry,
  FuelCardEntry,
  HomeSectionEntry,
  PartnerEntry,
  ReviewEntry,
  RoadEntry,
  ServiceCityEntry,
  ServiceEntry,
} from '../../src/lib/cms/collections';
import type { Category, Entry, City, Post } from '../../src/lib/cms/types';
import type { IntegrityData } from '../../src/lib/integrity';

export function makeEntry<TValues>(collection: string, slug: string, values: TValues, title = slug): Entry<TValues> {
  return {
    id: 1,
    collection,
    title,
    slug,
    status: 'published',
    published_at: '2026-12-08T09:00:00+00:00',
    position: 0,
    values,
    path: null,
    url: null,
    seo_title: null,
    seo_description: null,
  };
}

export function makeCity(slug: string, name: string, population: number, overrides: Partial<City> = {}): City {
  return {
    id: population,
    name,
    slug,
    region_name: null,
    federal_district: null,
    population,
    latitude: null,
    longitude: null,
    path: null,
    url: null,
    seo: null,
    ...overrides,
  };
}

export function makePost(slug: string, title: string, overrides: Partial<Post> = {}): Post {
  return {
    id: 1,
    title,
    slug,
    body: null,
    locale: 'ru',
    status: 'published',
    scheduled_at: null,
    published_at: '2026-12-08T09:00:00+00:00',
    is_index: true,
    is_featured: false,
    primary_category_id: null,
    path: null,
    url: null,
    blocks: [],
    categories: [],
    tags: [],
    seo: null,
    cover: null,
    banner: null,
    ...overrides,
  };
}

export function makeCategory(id: number, slug: string, name = slug): Category {
  return {
    id,
    name,
    slug,
    parent_id: null,
    is_index: true,
    full_path: null,
    url: null,
    seo: null,
  };
}

/** Полный набор связей без битых: эталон для проверки целостности. */
export function validIntegrityData(): IntegrityData {
  const services: ServiceEntry[] = [
    makeEntry('services', 'prikurit-avto', {
      name: 'Прикурить авто',
      parent_slug: 'tehpomosch',
      faq_refs: 'faq-1,faq-2',
      related_articles: 'kak-prikurit-avto',
    }),
    makeEntry('services', 'podvoz-benzina', { name: 'Подвоз бензина', parent_slug: 'toplivo' }),
  ];
  const serviceCity: ServiceCityEntry[] = [
    makeEntry('service-city', 'moscow-prikurit-avto', {
      service: 'prikurit-avto',
      city: 'moscow',
      faq: 'faq-1',
      related_cities: 'saint-petersburg',
    }),
  ];
  const fuelCards: FuelCardEntry[] = [makeEntry('fuel-cards', 'rosneft', { name: 'Роснефть', partner: 'partner-1' })];
  const roads: RoadEntry[] = [makeEntry('roads', 'm-8', { code: 'm-8', regions: 'moscow,saint-petersburg', azs_list: 'rosneft' })];
  const partners: PartnerEntry[] = [
    makeEntry('partners', 'partner-1', { name: 'Партнёр', cities: 'moscow', services: 'prikurit-avto' }),
  ];
  const faq: FaqEntry[] = [
    makeEntry('faq', 'faq-1', { question: 'Можно заказать бензин на дом?', cities: 'moscow', services: 'prikurit-avto' }),
    makeEntry('faq', 'faq-2', { question: 'Сколько ждать мастера?', services: 'prikurit-avto' }),
  ];
  const cases: CaseEntry[] = [
    makeEntry('cases', 'case-1', { city: 'moscow', service: 'prikurit-avto', review: 'review-1' }),
  ];
  const reviews: ReviewEntry[] = [makeEntry('reviews', 'review-1', { author: 'Иван', city: 'moscow', service: 'prikurit-avto' })];
  const homeSections: HomeSectionEntry[] = [
    makeEntry('home-sections', 'hero', { kind: 'hero', sort: 1 }),
    makeEntry('home-sections', 'services', { kind: 'services', items: 'prikurit-avto,podvoz-benzina', sort: 2 }),
    makeEntry('home-sections', 'map', { kind: 'map', sort: 3 }),
    makeEntry('home-sections', 'cities', { kind: 'cities', items: 'moscow', sort: 4 }),
    makeEntry('home-sections', 'faq', { kind: 'faq', sort: 5 }),
  ];
  const cities: City[] = [makeCity('moscow', 'Москва', 13_010_112), makeCity('saint_petersburg', 'Санкт-Петербург', 5_601_911)];
  const posts: Post[] = [makePost('kak-prikurit-avto', 'Как прикурить авто')];

  return { services, serviceCity, fuelCards, roads, partners, faq, cases, reviews, homeSections, cities, posts };
}
