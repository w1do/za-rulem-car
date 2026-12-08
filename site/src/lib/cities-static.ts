import type { City } from './cms/types';
import { CitySlugError, publicCitySlug } from './cities';

/**
 * Города, которых нет в справочнике CMS, но которые живут на сайте: 16 городов
 * Крыма (решение по ним — в CMS их справочнике не заводят, а на живом сайте
 * `/{city}` у них есть) и Щёлкино. Форма записи та же, что отдаёт CMS.
 *
 * Название и регион сняты с живых страниц (`data-city-name` / `data-city-region`
 * в списке городов на https://za-rulem.org/sevastopol). Координаты — центры
 * городов. Население заполнено только там, где значение подтверждено переписью,
 * остальное — `null`, как у CMS-города без поля: сайт такие поля не выводит.
 *
 * Щёлкино отдельным городом, а не алиасом CMS `shchyokino`: в CMS это Щёкино
 * Тульской области, а живая страница `/shchyolkino` — Щёлкино в Крыму
 * (`city-context` и разметка живой страницы: регион «Республика Крым»).
 */
export const STATIC_CITIES: readonly City[] = [
  {
    id: -1,
    name: 'Севастополь',
    slug: 'sevastopol',
    region_name: 'город Севастополь',
    federal_district: 'Южный',
    population: 547_820,
    latitude: '44.6166',
    longitude: '33.5254',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -2,
    name: 'Ялта',
    slug: 'yalta',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '44.4952',
    longitude: '34.1663',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -3,
    name: 'Керчь',
    slug: 'kerch',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: 154_621,
    latitude: '45.3531',
    longitude: '36.4746',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -4,
    name: 'Феодосия',
    slug: 'feodosiya',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '45.032',
    longitude: '35.3816',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -5,
    name: 'Симферополь',
    slug: 'simferopol',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: 340_540,
    latitude: '44.9521',
    longitude: '34.1024',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -6,
    name: 'Судак',
    slug: 'sudak',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '44.8507',
    longitude: '34.9745',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -7,
    name: 'Евпатория',
    slug: 'evpatoriya',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '45.1905',
    longitude: '33.3633',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -8,
    name: 'Алушта',
    slug: 'alushta',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '44.6765',
    longitude: '34.4108',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -9,
    name: 'Джанкой',
    slug: 'dzhankoy',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '45.7086',
    longitude: '34.3931',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -10,
    name: 'Красноперекопск',
    slug: 'krasnoperekopsk',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '45.9534',
    longitude: '33.7923',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -11,
    name: 'Саки',
    slug: 'saki',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '45.134',
    longitude: '33.6031',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -12,
    name: 'Бахчисарай',
    slug: 'bakhchisaray',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '44.7554',
    longitude: '33.8601',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -13,
    name: 'Армянск',
    slug: 'armyansk',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '46.1069',
    longitude: '33.6928',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -14,
    name: 'Алупка',
    slug: 'alupka',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '44.4195',
    longitude: '34.0436',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -15,
    name: 'Инкерман',
    slug: 'inkerman',
    region_name: 'город Севастополь',
    federal_district: 'Южный',
    population: null,
    latitude: '44.6108',
    longitude: '33.609',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -16,
    name: 'Старый Крым',
    slug: 'stary-krym',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '45.0292',
    longitude: '35.0894',
    path: null,
    url: null,
    seo: null,
  },
  {
    id: -17,
    name: 'Щёлкино',
    slug: 'shchyolkino',
    region_name: 'Республика Крым',
    federal_district: 'Южный',
    population: null,
    latitude: '45.4456',
    longitude: '35.8317',
    path: null,
    url: null,
    seo: null,
  },
];

function publicSlugOrNull(cmsSlug: string): string | null {
  try {
    return publicCitySlug(cmsSlug);
  } catch (error) {
    if (!(error instanceof CitySlugError)) throw error;
    return null;
  }
}

/**
 * Города CMS плюс статические: страницы, меню и sitemap получают один список.
 * CMS главнее — статический город с тем же публичным slug-ом отбрасывается,
 * поэтому заводение крымского города в CMS дубля не даст.
 */
export function mergeStaticCities(cities: readonly City[]): readonly City[] {
  const merged: City[] = [];
  const seen = new Set<string>();
  for (const city of cities) {
    const slug = publicSlugOrNull(city.slug);
    if (slug !== null) {
      if (seen.has(slug)) continue;
      seen.add(slug);
    }
    merged.push(city);
  }
  for (const city of STATIC_CITIES) {
    const slug = publicCitySlug(city.slug);
    if (seen.has(slug)) continue;
    seen.add(slug);
    merged.push(city);
  }
  return merged;
}
