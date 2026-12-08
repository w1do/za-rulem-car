import { findCityByPublicSlug } from './catalog';
import { cityLabel } from './cms/content';
import type { City } from './cms/types';

export interface ResolvedDriverCity {
  readonly city: City;
  readonly slug: string;
  readonly name: string;
}

/** Город для `/{city}/drivers`: ищем по публичному slug в справочнике CMS. */
export function resolveDriverCity(cities: readonly City[], slug: string): ResolvedDriverCity | null {
  const city = findCityByPublicSlug(cities, slug);
  if (city === null) return null;
  return { city, slug, name: cityLabel(city) };
}
