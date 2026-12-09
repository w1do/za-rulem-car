import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeCity, makeEntry } from './fixtures/cms';
import { CITY_CENTERS } from '../src/lib/api/city-centers';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import type { HomeSectionEntry } from '../src/lib/cms/collections';
import { homeSectionPlan } from '../src/lib/home';
import {
  citiesCountLabel,
  citiesInLabel,
  homeMapData,
  homeMapMarkers,
  homeMapTopCities,
} from '../src/lib/home-map';

function mapSection(sort: number): HomeSectionEntry {
  return makeEntry('home-sections', 'map', { kind: 'map', sort, is_published: true }, 'map');
}

function content(overrides: Partial<SiteContent> = {}): SiteContent {
  return { ...emptySiteContent(), ...overrides };
}

const MOSCOW = CITY_CENTERS['Москва'];
const KAZAN = CITY_CENTERS['Казань'];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('данные карты главной', () => {
  it('берёт координаты города из справочника CMS', () => {
    const data = homeMapData([
      makeCity('moscow', 'Москва', 13_010_112, {
        latitude: '55.7558',
        longitude: '37.6173',
        region_name: 'Москва',
      }),
      makeCity('kazan', 'Казань', 1_308_660, { latitude: '55.7963', longitude: '49.1088' }),
    ]);

    expect(data.cities).toEqual([
      { name: 'Москва', region: 'Москва', href: '/moscow', population: 13_010_112 },
      { name: 'Казань', region: null, href: '/kazan', population: 1_308_660 },
    ]);
    expect(data.points).toEqual([
      {
        name: 'Москва',
        region: 'Москва',
        href: '/moscow',
        population: 13_010_112,
        latitude: 55.7558,
        longitude: 37.6173,
      },
      {
        name: 'Казань',
        region: null,
        href: '/kazan',
        population: 1_308_660,
        latitude: 55.7963,
        longitude: 49.1088,
      },
    ]);
  });

  it('без координат ставит метку по центру города из справочника', () => {
    const data = homeMapData([makeCity('moscow', 'Москва', 13_010_112)]);

    expect(data.points).toEqual([
      {
        name: 'Москва',
        region: null,
        href: '/moscow',
        population: 13_010_112,
        latitude: MOSCOW?.lat,
        longitude: MOSCOW?.lon,
      },
    ]);
  });

  it('неполные координаты заменяет центром города', () => {
    const data = homeMapData([makeCity('kazan', 'Казань', 1_308_660, { latitude: '55.7963' })]);

    expect(data.points).toEqual([
      {
        name: 'Казань',
        region: null,
        href: '/kazan',
        population: 1_308_660,
        latitude: KAZAN?.lat,
        longitude: KAZAN?.lon,
      },
    ]);
  });

  it('город без координат и без центра остаётся только ссылкой и пишет предупреждение', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const data = homeMapData([makeCity('tula', 'Тула', 461_752)]);

    expect(data.cities).toEqual([{ name: 'Тула', region: null, href: '/tula', population: 461_752 }]);
    expect(data.points).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('Тула');
  });

  it('строит адрес метки общим реестром маршрутов', () => {
    const data = homeMapData([makeCity('saint_petersburg', 'Санкт-Петербург', 5_601_911)]);

    expect(data.cities.map((city) => city.href)).toEqual(['/saint-petersburg']);
    expect(data.points).toHaveLength(1);
  });

  it('подпись секции согласует числительное с числом городов', () => {
    expect(citiesInLabel(1)).toBe('в 1 городе');
    expect(citiesInLabel(21)).toBe('в 21 городе');
    expect(citiesInLabel(11)).toBe('в 11 городах');
    expect(citiesInLabel(24)).toBe('в 24 городах');
  });

  it('подпись с числом городов склоняет «город»', () => {
    expect(citiesCountLabel(1)).toBe('1 город');
    expect(citiesCountLabel(3)).toBe('3 города');
    expect(citiesCountLabel(11)).toBe('11 городов');
    expect(citiesCountLabel(19)).toBe('19 городов');
    expect(citiesCountLabel(22)).toBe('22 города');
  });

  it('остров получает метки без региона: подписи остаются в списке ссылок', () => {
    const data = homeMapData([
      makeCity('moscow', 'Москва', 13_010_112, {
        latitude: '55.7558',
        longitude: '37.6173',
        region_name: 'Москва',
      }),
    ]);

    expect(homeMapMarkers(data.points)).toEqual([
      { name: 'Москва', href: '/moscow', latitude: 55.7558, longitude: 37.6173 },
    ]);
  });
});

describe('топ городов под картой', () => {
  const MANY_CITIES = [
    makeCity('kazan', 'Казань', 1_308_660),
    makeCity('moscow', 'Москва', 13_010_112),
    makeCity('ekaterinburg', 'Екатеринбург', 1_536_565),
    makeCity('novosibirsk', 'Новосибирск', 1_633_595),
    makeCity('saint_petersburg', 'Санкт-Петербург', 5_601_911),
    makeCity('tula', 'Тула', 461_752),
  ];

  it('по умолчанию — пять крупнейших городов по населению', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    expect(homeMapTopCities(homeMapData(MANY_CITIES).cities).map((city) => city.name)).toEqual([
      'Москва',
      'Санкт-Петербург',
      'Новосибирск',
      'Екатеринбург',
      'Казань',
    ]);
  });

  it('при равном населении города идут по названию, без населения — в конце', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const data = homeMapData([
      makeCity('bryansk', 'Брянск', 400_000),
      makeCity('astrakhan', 'Астрахань', 400_000),
      makeCity('nalchik', 'Нальчик', 0, { population: null }),
    ]);

    expect(data.cities.map((city) => city.name)).toEqual(['Астрахань', 'Брянск', 'Нальчик']);
  });

  it('лимит топа не выходит за пределы списка', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const cities = homeMapData(MANY_CITIES).cities;

    expect(homeMapTopCities(cities, 2).map((city) => city.name)).toEqual(['Москва', 'Санкт-Петербург']);
    expect(homeMapTopCities(cities, 100)).toHaveLength(cities.length);
  });
});

describe('секция карты в плане главной', () => {
  it('стоит в плане сразу после услуг', () => {
    const plan = homeSectionPlan(
      content({
        services: [makeEntry('services', 'prikurit-avto', { name: 'Прикурить', parent_slug: 'tehpomosch' })],
        cities: [makeCity('moscow', 'Москва', 13_010_112)],
        homeSections: [
          makeEntry('home-sections', 'hero', { kind: 'hero', sort: 1 }),
          makeEntry('home-sections', 'services', { kind: 'services', sort: 2 }),
          mapSection(3),
          makeEntry('home-sections', 'cities', { kind: 'cities', sort: 4 }),
        ],
      }),
    );

    expect(plan.map((item) => item.kind)).toEqual(['hero', 'services', 'map', 'cities']);
  });

  it('без городов с координатами секция в план не попадает', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const plan = homeSectionPlan(
      content({ cities: [makeCity('tula', 'Тула', 461_752)], homeSections: [mapSection(3)] }),
    );

    expect(plan).toEqual([]);
  });

  it('неизвестный вид секции по-прежнему пропускается с предупреждением', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const plan = homeSectionPlan(
      content({
        cities: [makeCity('moscow', 'Москва', 13_010_112)],
        homeSections: [
          mapSection(1),
          makeEntry('home-sections', 'unknown', { kind: 'map_v2' as never, sort: 2 }),
        ],
      }),
    );

    expect(plan.map((item) => item.kind)).toEqual(['map']);
    expect(warn.mock.calls.some(([message]) => String(message).includes('unknown'))).toBe(true);
  });
});
