import type { PartnerEntry, ServiceEntry } from '@/lib/cms/collections';
import type { City } from '@/lib/cms/types';
import { readMedia, readNumber, readSlugList, readText } from '@/lib/cms/values';
import { homeMapCityPoint } from '@/lib/home-map';
import type { NearbyPartner, PartnerCity } from '@/lib/nearby';
import { routes } from '@/lib/routes';
import { initialsOf } from './hero-partners-data';

/**
 * Партнёры для карточек карты: данные коллекции `partners` сводятся к одному
 * виду, который понимают панель, карточка и модалка заявки. Координаты берутся
 * из городов партнёра (их центры), а если в values есть `latitude`/`longitude` —
 * свои. Это серверный модуль: остров получает уже готовые пропсы.
 */

/** Пределы координат: значение вне их считаем мусором и не показываем на карте. */
const LATITUDE_LIMIT = 90;
const LONGITUDE_LIMIT = 180;

function coordinate(value: unknown, limit: number): number | null {
  const number = readNumber(value);
  if (number === null || Math.abs(number) > limit) return null;
  return number;
}

function partnerCities(partner: PartnerEntry, cities: readonly City[]): readonly PartnerCity[] {
  const result: PartnerCity[] = [];
  for (const slug of readSlugList(partner.values.cities)) {
    const point = homeMapCityPoint(cities, slug);
    if (point === null) continue;
    result.push({ slug, name: point.name, latitude: point.latitude, longitude: point.longitude });
  }
  return result;
}

function partnerServices(
  partner: PartnerEntry,
  services: readonly ServiceEntry[],
): readonly string[] {
  const labels: string[] = [];
  for (const slug of readSlugList(partner.values.services)) {
    const service = services.find((entry) => entry.slug === slug);
    if (service === undefined) continue;
    labels.push(readText(service.values.name) ?? service.title);
  }
  return labels;
}

/** Партнёры в порядке CMS (`sort`) — панель без выбранной точки сохраняет его. */
export function mapPartners(
  partners: readonly PartnerEntry[],
  cities: readonly City[],
  services: readonly ServiceEntry[],
): readonly NearbyPartner[] {
  const result: NearbyPartner[] = [];

  for (const partner of partners) {
    let href: string;
    try {
      href = routes.partner(partner.slug);
    } catch {
      console.warn(`[site] партнёр «${partner.slug}»: slug не годится для адреса — карточки нет`);
      continue;
    }

    const name = readText(partner.values.name) ?? partner.title;
    const logo = readMedia(partner.values.logo);
    const latitude = coordinate(partner.values.latitude, LATITUDE_LIMIT);
    const longitude = coordinate(partner.values.longitude, LONGITUDE_LIMIT);
    const cityPoints = partnerCities(partner, cities);

    result.push({
      slug: partner.slug,
      name,
      initials: initialsOf(name),
      description: readText(partner.values.description) ?? readText(partner.values.body),
      discount: readText(partner.values.discount),
      services: partnerServices(partner, services),
      phone: readText(partner.values.phone),
      siteUrl: readText(partner.values.site_url),
      href,
      logo: logo === null ? null : { url: logo.url, alt: logo.alt ?? null },
      sort: readNumber(partner.values.sort),
      point: latitude !== null && longitude !== null ? { latitude, longitude } : null,
      cities: cityPoints,
    });
  }

  return result;
}
