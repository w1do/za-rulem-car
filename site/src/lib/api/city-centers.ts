import type { MetaOption } from './types';

/**
 * Центры городов пилота: форма заявки подставляет координаты, когда человек
 * выбирает город, но точку всё равно можно поправить руками.
 */
export const CITY_CENTERS: Readonly<Record<string, { readonly lat: number; readonly lon: number }>> = {
  Москва: { lat: 55.7558, lon: 37.6173 },
  'Санкт-Петербург': { lat: 59.9343, lon: 30.3351 },
  Казань: { lat: 55.7963, lon: 49.1088 },
  Екатеринбург: { lat: 56.8389, lon: 60.6057 },
  Новосибирск: { lat: 55.0084, lon: 82.9357 },
};

/** Центр города по русскому названию из API; `null` — координат нет. */
export function cityCenter(name: string | null): { readonly lat: number; readonly lon: number } | null {
  if (name === null) return null;
  return CITY_CENTERS[name] ?? null;
}

export interface CityChoice {
  readonly value: string;
  readonly label: string;
  readonly lat: number | null;
  readonly lon: number | null;
}

export function cityChoices(cities: readonly MetaOption[]): readonly CityChoice[] {
  return cities.map((city) => {
    const center = CITY_CENTERS[city.value];
    return {
      value: city.value,
      label: city.label,
      lat: center?.lat ?? null,
      lon: center?.lon ?? null,
    };
  });
}
