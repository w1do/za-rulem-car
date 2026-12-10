import { cityCenter } from './api/city-centers';
import { findCityByPublicSlug } from './catalog';
import { cityNoun } from './city-search';
import { uniquePublicCitySlugs } from './cities';
import { cityLabel } from './cms/content';
import type { City } from './cms/types';
import { readNumber, readText } from './cms/values';
import { routes } from './routes';

/**
 * Данные карты главной: все города сайта ссылками и метки тех, у кого есть
 * координаты. Источник тот же, что у страницы `/goroda` и реестра маршрутов,
 * поэтому адрес метки и адрес города не могут разойтись.
 *
 * Координаты берутся из `City.latitude`/`longitude`; если их нет, город
 * встаёт по центру из справочника `CITY_CENTERS`. Город без координат и без
 * фолбэка остаётся в списке ссылок под картой: страница у него есть, метки нет.
 */

/** Ссылка на город: есть у любого опубликованного города. */
export interface HomeMapCity {
  readonly name: string;
  readonly region: string | null;
  readonly href: string;
  /** Население: по нему список под картой идёт от крупных к мелким. */
  readonly population: number | null;
}

/** Метка острова: только то, что нужно Leaflet — пропсы едут в HTML страницы. */
export interface HomeMapMarker {
  readonly name: string;
  readonly href: string;
  readonly latitude: number;
  readonly longitude: number;
}

/** Метка на карте: город с координатами и подписью. */
export interface HomeMapPoint extends HomeMapCity, HomeMapMarker {}

export interface HomeMapData {
  /** Все города сайта по убыванию населения — список ссылок под картой. */
  readonly cities: readonly HomeMapCity[];
  /** Города с координатами — метки карты и счётчик секции. */
  readonly points: readonly HomeMapPoint[];
}

function coordinate(value: unknown, limit: number): number | null {
  const number = readNumber(value);
  if (number === null || Math.abs(number) > limit) return null;
  return number;
}

/** «19 городов», «1 город»: подпись с числом городов. */
export function citiesCountLabel(count: number): string {
  return `${count} ${cityNoun(count)}`;
}

/** «в 24 городах», «в 1 городе»: числительное согласуется с подписью секции. */
export function citiesInLabel(count: number): string {
  const rest = count % 100;
  const word = rest % 10 === 1 && rest !== 11 ? 'городе' : 'городах';
  return `в ${count} ${word}`;
}

/** Сколько городов показываем под картой, пока поиск пустой. */
export const HOME_MAP_TOP_CITIES = 5;

/** Крупнейшие города списка: порядок уже задан `homeMapData`. */
export function homeMapTopCities(
  cities: readonly HomeMapCity[],
  limit: number = HOME_MAP_TOP_CITIES,
): readonly HomeMapCity[] {
  return cities.slice(0, Math.max(0, limit));
}

export function homeMapData(cities: readonly City[]): HomeMapData {
  const links: HomeMapCity[] = [];
  const points: HomeMapPoint[] = [];

  for (const slug of uniquePublicCitySlugs(cities)) {
    const city = findCityByPublicSlug(cities, slug);
    if (city === null) continue;

    const link: HomeMapCity = {
      name: cityLabel(city),
      region: readText(city.region_name),
      href: routes.city(slug),
      population: city.population,
    };
    links.push(link);

    const latitude = coordinate(city.latitude, 90);
    const longitude = coordinate(city.longitude, 180);
    if (latitude !== null && longitude !== null) {
      points.push({ ...link, latitude, longitude });
      continue;
    }

    const center = cityCenter(readText(city.name));
    if (center !== null) {
      points.push({ ...link, latitude: center.lat, longitude: center.lon });
      continue;
    }

    console.warn(`[site] город «${link.name}» без координат — только в списке ссылок карты`);
  }

  links.sort(
    (left, right) =>
      (right.population ?? 0) - (left.population ?? 0) || left.name.localeCompare(right.name, 'ru'),
  );

  return { cities: links, points };
}

/** Метки для острова: регион в карте не нужен, а вес пропсов на главной заметен. */
export function homeMapMarkers(points: readonly HomeMapPoint[]): readonly HomeMapMarker[] {
  return points.map(({ name, href, latitude, longitude }) => ({ name, href, latitude, longitude }));
}

/** Точка старта карты: центр текущего города по его публичному slug. */
export function homeMapCityPoint(cities: readonly City[], publicSlug: string): HomeMapPoint | null {
  const city = findCityByPublicSlug(cities, publicSlug);
  if (city === null) return null;

  const center = cityCenter(readText(city.name));
  const latitude = coordinate(city.latitude, 90) ?? center?.lat ?? null;
  const longitude = coordinate(city.longitude, 180) ?? center?.lon ?? null;
  if (latitude === null || longitude === null) return null;

  return {
    name: cityLabel(city),
    region: readText(city.region_name),
    href: routes.city(publicSlug),
    population: city.population,
    latitude,
    longitude,
  };
}
