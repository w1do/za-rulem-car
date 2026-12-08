import { describe, expect, it } from 'vitest';
import { resolveDriverCity } from '../src/lib/driver-city';
import { RouteError, routes } from '../src/lib/routes';
import type { City } from '../src/lib/cms/types';

const CITIES: readonly City[] = [
  {
    id: 1,
    name: 'Москва',
    slug: 'moscow',
    region_name: 'Москва',
    federal_district: null,
    population: null,
    latitude: null,
    longitude: null,
    path: null,
    url: null,
    seo: null,
  },
  {
    id: 2,
    name: 'Санкт-Петербург',
    slug: 'saint_petersburg',
    region_name: 'Санкт-Петербург',
    federal_district: null,
    population: null,
    latitude: null,
    longitude: null,
    path: null,
    url: null,
    seo: null,
  },
];

describe('городской каталог /{city}/drivers', () => {
  it('строит адрес из публичного slug', () => {
    expect(routes.cityDrivers('moscow')).toBe('/moscow/drivers');
    expect(routes.cityDrivers('saint-petersburg')).toBe('/saint-petersburg/drivers');
  });

  it('резолвит город по публичному slug и берёт русское название для API', () => {
    expect(resolveDriverCity(CITIES, 'moscow')?.name).toBe('Москва');
    expect(resolveDriverCity(CITIES, 'saint-petersburg')?.name).toBe('Санкт-Петербург');
    expect(resolveDriverCity(CITIES, 'unknown')).toBeNull();
  });

  it('проверяет id карточки исполнителя', () => {
    expect(routes.driver(2)).toBe('/drivers/2');
    expect(() => routes.driver(0)).toThrow(RouteError);
    expect(() => routes.driver(1.5)).toThrow(RouteError);
  });
});
