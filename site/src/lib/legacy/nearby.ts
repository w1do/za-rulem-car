/**
 * Города для перелинковки городских чатов: сначала соседи по региону, затем
 * крупные города CMS. Данные берутся только из CMS (`cities.ts` + `region_name`),
 * ничего не досочиняется.
 */
import { publicCitySlug } from '@/lib/cities';
import type { City } from '@/lib/cms/types';
import { cityLabel } from '@/lib/cms/content';

export interface NearbyCity {
  readonly slug: string;
  readonly name: string;
  readonly region: string | null;
}

function toNearby(city: City): NearbyCity | null {
  let slug: string;
  try {
    slug = publicCitySlug(city.slug);
  } catch {
    return null;
  }
  return { slug, name: cityLabel(city), region: city.region_name };
}

/** Соседние города: свой регион первым, дальше — по населению, без текущего города. */
export function nearbyCities(cities: readonly City[], current: City, limit = 12): readonly NearbyCity[] {
  const currentSlug = publicCitySlug(current.slug);
  const currentRegion = current.region_name;
  const others: { city: City; nearby: NearbyCity }[] = [];
  for (const city of cities) {
    const nearby = toNearby(city);
    if (nearby === null || nearby.slug === currentSlug) continue;
    others.push({ city, nearby });
  }
  others.sort((a, b) => {
    const sameRegionA = currentRegion !== null && a.city.region_name === currentRegion ? 0 : 1;
    const sameRegionB = currentRegion !== null && b.city.region_name === currentRegion ? 0 : 1;
    if (sameRegionA !== sameRegionB) return sameRegionA - sameRegionB;
    const populationA = a.city.population ?? 0;
    const populationB = b.city.population ?? 0;
    if (populationA !== populationB) return populationB - populationA;
    return a.nearby.name.localeCompare(b.nearby.name, 'ru');
  });
  return others.slice(0, limit).map((item) => item.nearby);
}
