import { describe, expect, it } from 'vitest';
import { citySlugIndex, publicCitySlug } from '../src/lib/cities';
import { STATIC_CITIES, mergeStaticCities } from '../src/lib/cities-static';
import { makeCity } from './fixtures/cms';

const CRIMEA_SLUGS: readonly string[] = [
  'sevastopol',
  'yalta',
  'kerch',
  'feodosiya',
  'simferopol',
  'sudak',
  'evpatoriya',
  'alushta',
  'dzhankoy',
  'krasnoperekopsk',
  'saki',
  'bakhchisaray',
  'armyansk',
  'alupka',
  'inkerman',
  'stary-krym',
  'shchyolkino',
];

describe('статические города Крыма', () => {
  it('в словаре 16 городов Крыма и Щёлкино — с публичными slug-ами живого сайта', () => {
    expect(STATIC_CITIES.map((city) => city.slug)).toEqual(CRIMEA_SLUGS);
  });

  it('slug-и уже публичные: адрес равен slug-у и обратный резолв однозначен', () => {
    for (const city of STATIC_CITIES) {
      expect(publicCitySlug(city.slug)).toBe(city.slug);
    }
    expect(citySlugIndex(CRIMEA_SLUGS).size).toBe(CRIMEA_SLUGS.length);
  });

  it('названия и регионы — как в списке городов живого сайта', () => {
    const byName = new Map(STATIC_CITIES.map((city) => [city.name, city.region_name]));
    expect(byName.get('Севастополь')).toBe('город Севастополь');
    expect(byName.get('Инкерман')).toBe('город Севастополь');
    expect(byName.get('Ялта')).toBe('Республика Крым');
    expect(byName.get('Старый Крым')).toBe('Республика Крым');
    expect(byName.get('Щёлкино')).toBe('Республика Крым');
    expect(STATIC_CITIES.every((city) => city.name.trim() !== '')).toBe(true);
    expect(STATIC_CITIES.every((city) => city.federal_district === 'Южный')).toBe(true);
  });

  it('координаты заполнены и лежат в границах Крыма', () => {
    for (const city of STATIC_CITIES) {
      const lat = Number(city.latitude);
      const lon = Number(city.longitude);
      expect(Number.isFinite(lat)).toBe(true);
      expect(Number.isFinite(lon)).toBe(true);
      expect(lat).toBeGreaterThan(44);
      expect(lat).toBeLessThan(47);
      expect(lon).toBeGreaterThan(32);
      expect(lon).toBeLessThan(37);
    }
  });

  it('население заполнено только положительным числом или null', () => {
    for (const city of STATIC_CITIES) {
      if (city.population === null) continue;
      expect(city.population).toBeGreaterThan(0);
    }
  });

  it('uid-и не пересекаются с номерами записей CMS', () => {
    const ids = STATIC_CITIES.map((city) => city.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => id < 0)).toBe(true);
  });
});

describe('подмешивание статических городов к справочнику CMS', () => {
  const cmsCities = [makeCity('moscow', 'Москва', 13_000_000), makeCity('saint-petersburg', 'Санкт-Петербург', 5_600_000)];

  it('добавляет города Крыма после городов CMS', () => {
    const merged = mergeStaticCities(cmsCities);

    expect(merged).toHaveLength(cmsCities.length + STATIC_CITIES.length);
    expect(merged.slice(0, cmsCities.length).map((city) => city.slug)).toEqual(['moscow', 'saint-petersburg']);
    expect(merged.at(-1)?.slug).toBe(STATIC_CITIES.at(-1)?.slug);
    expect(merged.map((city) => city.slug)).toContain('shchyolkino');
  });

  it('не дублирует город, который уже пришёл из CMS', () => {
    const fromCms = makeCity('sevastopol', 'Севастополь', 547_820);
    const merged = mergeStaticCities([...cmsCities, fromCms]);

    expect(merged.filter((city) => city.slug === 'sevastopol')).toHaveLength(1);
    expect(merged.find((city) => city.slug === 'sevastopol')).toBe(fromCms);
  });

  it('не дублирует и дефисную форму CMS-города', () => {
    const merged = mergeStaticCities([makeCity('saint_petersburg', 'Санкт-Петербург', 5_600_000)]);
    expect(merged.map((city) => publicCitySlug(city.slug))).toContain('saint-petersburg');
    expect(merged).toHaveLength(1 + STATIC_CITIES.length);
  });

  it('не падает на CMS-городе с непубличным slug-ом', () => {
    const broken = makeCity('Moscow', 'Москва', 13_000_000);
    const merged = mergeStaticCities([broken]);

    expect(merged[0]).toBe(broken);
    expect(merged).toHaveLength(1 + STATIC_CITIES.length);
  });
});
