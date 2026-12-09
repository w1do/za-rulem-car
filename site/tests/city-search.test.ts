import { describe, expect, it } from 'vitest';
import {
  cityListState,
  citiesRestLabel,
  CITY_SEARCH_LIMIT,
  normalizeCityQuery,
  searchCities,
} from '../src/lib/city-search';
import type { SearchableCity } from '../src/lib/city-search';

function city(name: string, region: string | null): SearchableCity {
  return { name, region, href: `/${name.toLowerCase()}` };
}

const CITIES: readonly SearchableCity[] = [
  city('Москва', 'Москва'),
  city('Санкт-Петербург', 'Ленинградская область'),
  city('Казань', 'Республика Татарстан'),
  city('Орёл', 'Орловская область'),
  city('Нижний Новгород', 'Нижегородская область'),
];

describe('нормализация поискового запроса', () => {
  it('убирает края, приводит регистр и меняет «ё» на «е»', () => {
    expect(normalizeCityQuery('  Орёл  ')).toBe('орел');
    expect(normalizeCityQuery('МОСКВА')).toBe('москва');
  });

  it('читает дефисы и лишние пробелы как один пробел', () => {
    expect(normalizeCityQuery('Санкт-Петербург')).toBe('санкт петербург');
    expect(normalizeCityQuery('нижний   новгород')).toBe('нижний новгород');
  });
});

describe('поиск городов по названию и области', () => {
  it('находит город без учёта регистра и «ё»', () => {
    expect(searchCities(CITIES, 'орел').matches.map((item) => item.name)).toEqual(['Орёл']);
    expect(searchCities(CITIES, 'МОСКВА').matches.map((item) => item.name)).toEqual(['Москва']);
  });

  it('находит по области', () => {
    expect(searchCities(CITIES, 'татарстан').matches.map((item) => item.name)).toEqual(['Казань']);
    expect(searchCities(CITIES, 'нижегородская').matches.map((item) => item.name)).toEqual([
      'Нижний Новгород',
    ]);
  });

  it('понимает город, написанный через пробел вместо дефиса', () => {
    expect(searchCities(CITIES, 'санкт петербург').matches.map((item) => item.name)).toEqual([
      'Санкт-Петербург',
    ]);
  });

  it('пустой запрос ничего не ищет: список остаётся готовым топом', () => {
    expect(searchCities(CITIES, '   ')).toEqual({ matches: [], total: 0 });
  });

  it('отдаёт не больше лимита, но считает все совпадения', () => {
    const many = Array.from({ length: 30 }, (_, index) => city(`Город ${index}`, null));
    const result = searchCities(many, 'город');

    expect(result.matches).toHaveLength(CITY_SEARCH_LIMIT);
    expect(result.total).toBe(30);
  });

  it('без совпадений отдаёт пустой список и нулевой счётчик', () => {
    expect(searchCities(CITIES, 'атлантида')).toEqual({ matches: [], total: 0 });
  });
});

describe('подпись остатка за лимитом', () => {
  it('согласует «город» с числом', () => {
    expect(citiesRestLabel(1)).toBe('и ещё 1 город');
    expect(citiesRestLabel(2)).toBe('и ещё 2 города');
    expect(citiesRestLabel(4)).toBe('и ещё 4 города');
    expect(citiesRestLabel(5)).toBe('и ещё 5 городов');
    expect(citiesRestLabel(11)).toBe('и ещё 11 городов');
    expect(citiesRestLabel(21)).toBe('и ещё 21 город');
  });

  it('на нуле подписи нет', () => {
    expect(citiesRestLabel(0)).toBe('');
  });
});

describe('состояние списка под картой', () => {
  const MANY = Array.from({ length: 30 }, (_, index) => city(`Город ${index}`, null));

  it('пустой запрос возвращает исходный топ без подписей и счётчика', () => {
    const state = cityListState(MANY, '   ', 5);

    expect(state.cities.map((item) => item.name)).toEqual(MANY.slice(0, 5).map((item) => item.name));
    expect(state.note).toBe('');
    expect(state.empty).toBe(false);
    expect(state.status).toBe('');
  });

  it('после поиска и очистки поля следов поиска не остаётся', () => {
    const found = cityListState(MANY, 'город', 5);
    expect(found.cities).toHaveLength(CITY_SEARCH_LIMIT);
    expect(found.note).toBe('и ещё 6 городов');
    expect(found.status).toBe('Найдено: 30');

    const cleared = cityListState(MANY, '', 5);
    expect(cleared.cities.map((item) => item.name)).toEqual(MANY.slice(0, 5).map((item) => item.name));
    expect(cleared.note).toBe('');
    expect(cleared.empty).toBe(false);
    expect(cleared.status).toBe('');
  });

  it('без совпадений показывает пустое состояние', () => {
    const state = cityListState(CITIES, 'атлантида', 5);

    expect(state.cities).toEqual([]);
    expect(state.note).toBe('');
    expect(state.empty).toBe(true);
    expect(state.status).toBe('Найдено: 0');
  });
});
