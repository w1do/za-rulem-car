/**
 * Поиск по списку городов: живьём в браузере, поэтому модуль без зависимостей
 * от CMS и маршрутов — его импортирует и серверная разметка, и клиентский скрипт.
 */

/** Город для поиска: только то, что видно на карточке и нужно ссылке. */
export interface SearchableCity {
  readonly name: string;
  readonly region: string | null;
  readonly href: string;
}

/** Сколько совпадений показываем разом: остальное уходит в подпись «и ещё N». */
export const CITY_SEARCH_LIMIT = 24;

export interface CitySearchResult<T extends SearchableCity> {
  /** Совпадения в исходном порядке, не больше лимита. */
  readonly matches: readonly T[];
  /** Сколько всего совпадений: по нему считается «и ещё N». */
  readonly total: number;
}

/** Существительное «город» в форме, согласованной с числом: 1 город, 2 города, 11 городов. */
export function cityNoun(count: number): string {
  const rest = Math.abs(count) % 100;
  const last = rest % 10;
  if (last === 1 && rest !== 11) return 'город';
  if (last >= 2 && last <= 4 && (rest < 12 || rest > 14)) return 'города';
  return 'городов';
}

/** Подпись остатка за лимитом: «и ещё 12 городов», «и ещё 1 город»; для нуля подписи нет. */
export function citiesRestLabel(count: number): string {
  return count <= 0 ? '' : `и ещё ${count} ${cityNoun(count)}`;
}

/** Что показывает список под картой: города, подпись остатка, пустое состояние и счётчик. */
export interface CityListState<T extends SearchableCity> {
  readonly cities: readonly T[];
  readonly note: string;
  readonly empty: boolean;
  readonly status: string;
}

/**
 * Состояние списка для поисковой строки. Пустой запрос возвращает исходный топ
 * без подписей и счётчика — очистка поля не оставляет следов поиска.
 */
export function cityListState<T extends SearchableCity>(
  cities: readonly T[],
  query: string,
  top: number,
): CityListState<T> {
  if (normalizeCityQuery(query) === '') {
    return { cities: cities.slice(0, Math.max(0, top)), note: '', empty: false, status: '' };
  }

  const { matches, total } = searchCities(cities, query);
  return {
    cities: matches,
    note: citiesRestLabel(total - matches.length),
    empty: total === 0,
    status: `Найдено: ${total}`,
  };
}

/**
 * Запрос к поиску: регистр не важен, «ё» ищется как «е», дефисы и лишние
 * пробелы читаются как один пробел — «санкт петербург» находит
 * «Санкт-Петербург».
 */
export function normalizeCityQuery(value: string): string {
  return value
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replaceAll(/[-–—]/gu, ' ')
    .replaceAll(/\s+/gu, ' ')
    .trim();
}

function cityMatches(city: SearchableCity, needle: string): boolean {
  if (normalizeCityQuery(city.name).includes(needle)) return true;
  return city.region !== null && normalizeCityQuery(city.region).includes(needle);
}

/**
 * Совпадения по названию города или области. Пустой запрос — пустой результат:
 * пока поле не заполнено, список под картой показывает готовый топ.
 */
export function searchCities<T extends SearchableCity>(
  cities: readonly T[],
  query: string,
  limit: number = CITY_SEARCH_LIMIT,
): CitySearchResult<T> {
  const needle = normalizeCityQuery(query);
  if (needle === '') return { matches: [], total: 0 };

  const matches: T[] = [];
  let total = 0;
  for (const city of cities) {
    if (!cityMatches(city, needle)) continue;
    total += 1;
    if (matches.length < Math.max(0, limit)) matches.push(city);
  }
  return { matches, total };
}
