import { describe, expect, it } from 'vitest';
import {
  catalogEmptyText,
  catalogHrefFor,
  catalogPageCount,
  parseCatalogFilters,
} from '../src/lib/api/catalog';
import { routes } from '../src/lib/routes';

describe('фильтры каталога', () => {
  it('разбирает query и зажимает радиус', () => {
    const filters = parseCatalogFilters(new URLSearchParams('service=tech_help&city=Москва&radius=900&page=3'));
    expect(filters).toEqual({ service: 'tech_help', city: 'Москва', radiusKm: 500, page: 3 });
  });

  it('отбрасывает неизвестную услугу и пустой город', () => {
    const filters = parseCatalogFilters(new URLSearchParams('service=unknown&city=&radius=abc&page=-2'));
    expect(filters).toEqual({ service: null, city: null, radiusKm: 50, page: 1 });
  });

  it('не пишет в URL значения по умолчанию', () => {
    expect(catalogHrefFor(routes.drivers(), {})).toBe('/drivers');
    expect(catalogHrefFor(routes.cityDrivers('moscow'), { service: 'fuel_delivery', page: 2 })).toBe(
      '/moscow/drivers?service=fuel_delivery&page=2',
    );
  });

  it('считает страницы и текст пустого состояния', () => {
    expect(catalogPageCount(0)).toBe(0);
    expect(catalogPageCount(25)).toBe(3);
    expect(catalogEmptyText({ service: null, city: 'Казань', radiusKm: 50, page: 1 })).toContain('Казань');
  });
});
