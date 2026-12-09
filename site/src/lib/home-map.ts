import { cityCenter } from './api/city-centers';
import { findCityByPublicSlug } from './catalog';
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
  const rest = count % 100;
  const last = rest % 10;
  const word =
    last === 1 && rest !== 11
      ? 'город'
      : last >= 2 && last <= 4 && (rest < 12 || rest > 14)
        ? 'города'
        : 'городов';
  return `${count} ${word}`;
}

/** «в 24 городах», «в 1 городе»: числительное согласуется с подписью секции. */
export function citiesInLabel(count: number): string {
  const rest = count % 100;
  const word = rest % 10 === 1 && rest !== 11 ? 'городе' : 'городах';
  return `в ${count} ${word}`;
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

  return { cities: links, points };
}

/** Метки для острова: регион в карте не нужен, а вес пропсов на главной заметен. */
export function homeMapMarkers(points: readonly HomeMapPoint[]): readonly HomeMapMarker[] {
  return points.map(({ name, href, latitude, longitude }) => ({ name, href, latitude, longitude }));
}
