import { getCmsClient } from './cms';
import { cityLabel, loadCities } from './cms/content';
import type { City } from './cms/types';
import { STATIC_CITIES } from './cities-static';
import { citySlugIndex } from './cities';
import { getSiteEnv } from './env';

/**
 * Город запроса: первый сегмент адреса, а на нейтральных страницах — cookie.
 * Город рендерит сервер, клиенту cookie не нужна, поэтому `HttpOnly`.
 */
export const CITY_COOKIE = 'zr_city';
/** Год в секундах: `Max-Age` cookie города. */
export const CITY_COOKIE_MAX_AGE = 31_536_000;

export interface CityContext {
  readonly slug: string;
  readonly name: string;
}

export interface CityResolution {
  /** Город текущей страницы; `null` — город не определён. */
  readonly city: CityContext | null;
  /** Город, который надо запомнить в cookie: только при смене города. */
  readonly remember: CityContext | null;
}

/** Опции cookie города: живёт год, на весь сайт, читается только сервером. */
export function cityCookieOptions(): {
  readonly path: string;
  readonly httpOnly: boolean;
  readonly sameSite: 'lax';
  readonly secure: boolean;
  readonly maxAge: number;
} {
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: getSiteEnv().siteUrl.startsWith('https://'),
    maxAge: CITY_COOKIE_MAX_AGE,
  };
}

/**
 * Справочник городов для middleware: CMS плюс статический реестр Крыма.
 * Без CMS город из адреса всё равно находится по статике, шапка не пустеет.
 */
export async function cityCatalog(): Promise<readonly City[]> {
  try {
    return await loadCities(getCmsClient());
  } catch (error) {
    console.warn('[site] город без данных CMS:', error instanceof Error ? error.message : error);
    return STATIC_CITIES;
  }
}

/** Первый сегмент пути; `null` для корня. Публичные slug-и городов — латиница. */
function firstSegment(pathname: string): string | null {
  return pathname.split('/').find((segment) => segment !== '') ?? null;
}

function indexOf(cities: readonly City[]): ReadonlyMap<string, string> {
  try {
    return citySlugIndex(cities.map((city) => city.slug));
  } catch (error) {
    console.warn('[site] индекс городов не построен:', error instanceof Error ? error.message : error);
    return new Map();
  }
}

function cityOf(cities: readonly City[], index: ReadonlyMap<string, string>, publicSlug: string): CityContext | null {
  const cmsSlug = index.get(publicSlug);
  if (cmsSlug === undefined) return null;
  const city = cities.find((item) => item.slug === cmsSlug);
  if (city === undefined) return null;
  return { slug: publicSlug, name: cityLabel(city) };
}

/**
 * Город из первого сегмента адреса, иначе из cookie. Неизвестный слаг
 * (в адресе или в cookie) игнорируется: 404 отдают сами страницы, а не middleware.
 * Cookie обновляется только когда город в адресе отличается от сохранённого.
 */
export function resolveCity(
  cities: readonly City[],
  pathname: string,
  cookieSlug: string | null,
): CityResolution {
  const index = indexOf(cities);
  const segment = firstSegment(pathname);
  const fromUrl = segment === null ? null : cityOf(cities, index, segment);
  if (fromUrl !== null) {
    return { city: fromUrl, remember: cookieSlug === fromUrl.slug ? null : fromUrl };
  }
  return { city: cookieSlug === null ? null : cityOf(cities, index, cookieSlug), remember: null };
}
