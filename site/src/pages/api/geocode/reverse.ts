import type { APIRoute } from 'astro';
import { readText } from '@/lib/cms/values';
import { getSiteEnv } from '@/lib/env';

/**
 * Обратное геокодирование для карты главной: координаты точки → адрес.
 * Клиент ходит только сюда, поэтому внешний сервис не видит браузер человека,
 * а его лимиты закрывает кэш в памяти: ключ — координаты до четвёртого знака
 * (около 11 м), запись живёт сутки, держим 500 последних.
 *
 * Nominatim отдаёт ответ без ключа, но требует осмысленный `User-Agent` с
 * контактом сайта и таймаут: без него зависший запрос держал бы воркер.
 */

const GEOCODE_URL = 'https://nominatim.openstreetmap.org/reverse';
const TIMEOUT_MS = 4000;
const TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_LIMIT = 500;

/** Координаты города после запятой в ответе не нужны — адрес и так текстовый. */
export interface ReverseAddress {
  readonly address: string;
  readonly city: string | null;
}

interface CacheEntry {
  readonly value: ReverseAddress;
  readonly expiresAt: number;
}

const cache = new Map<string, CacheEntry>();

/** Запросы одной точки, которые уже летят: второй ждёт первый, а не дублирует его. */
const inFlight = new Map<string, Promise<ReverseAddress | null>>();

/** Только для тестов: сбрасывает кэш между сценариями. */
export function clearGeocodeCache(): void {
  cache.clear();
  inFlight.clear();
}

/** Ключ кэша: четвёртый знак — это шаг около 11 м, внутри города это одна точка. */
export function geocodeCacheKey(latitude: number, longitude: number): string {
  return `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
}

function cached(key: string, now: number): ReverseAddress | null {
  const entry = cache.get(key);
  if (entry === undefined) return null;
  if (entry.expiresAt <= now) {
    cache.delete(key);
    return null;
  }
  // LRU: обращение поднимает запись в конец очереди вытеснения.
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function remember(key: string, value: ReverseAddress, now: number): void {
  cache.set(key, { value, expiresAt: now + TTL_MS });
  while (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Город из `address` Nominatim: у деревень и посёлков свои ключи. */
function cityOf(parts: Record<string, unknown>): string | null {
  const keys = ['city', 'town', 'village', 'municipality', 'county', 'state_district', 'state'];
  for (const key of keys) {
    const value = readText(parts[key]);
    if (value !== null) return value;
  }
  return null;
}

export interface GeocodeDeps {
  /** Подмена `fetch` в тестах. */
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

async function requestNominatim(
  latitude: number,
  longitude: number,
  deps: GeocodeDeps,
): Promise<ReverseAddress | null> {
  const env = getSiteEnv();
  const fetchImpl = deps.fetchImpl ?? fetch;
  const query = new URLSearchParams({
    format: 'jsonv2',
    'accept-language': 'ru',
    lat: latitude.toFixed(6),
    lon: longitude.toFixed(6),
  });

  let response: Response;
  try {
    response = await fetchImpl(`${GEOCODE_URL}?${query.toString()}`, {
      headers: {
        Accept: 'application/json',
        'User-Agent': `ZaRulemMap/1.0 (+${env.siteUrl})`,
        Referer: `${env.siteUrl}/`,
      },
      signal: AbortSignal.timeout(deps.timeoutMs ?? TIMEOUT_MS),
    });
  } catch {
    return null;
  }
  if (!response.ok) return null;

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return null;
  }
  if (!isRecord(body)) return null;

  const address = readText(body['display_name']);
  if (address === null) return null;
  const parts = body['address'];
  return { address, city: isRecord(parts) ? cityOf(parts) : null };
}

/** Адрес по координатам: кэш, затем запрос к Nominatim. `null` — адрес не получен. */
export async function reverseGeocode(
  latitude: number,
  longitude: number,
  deps: GeocodeDeps = {},
): Promise<ReverseAddress | null> {
  const key = geocodeCacheKey(latitude, longitude);
  const now = Date.now();
  const known = cached(key, now);
  if (known !== null) return known;

  const running = inFlight.get(key);
  if (running !== undefined) return running;

  const request = requestNominatim(latitude, longitude, deps).finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, request);

  const result = await request;
  if (result === null) return null;
  remember(key, result, now);
  return result;
}

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function errorResponse(status: number, code: string, message: string): Response {
  return jsonResponse({ error: { code, message } }, status);
}

function coordinate(raw: string | null, limit: number): number | null {
  if (raw === null || raw.trim() === '') return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || Math.abs(value) > limit) return null;
  return value;
}

export const GET: APIRoute = async ({ url }) => {
  const latitude = coordinate(url.searchParams.get('lat'), 90);
  const longitude = coordinate(url.searchParams.get('lon'), 180);
  if (latitude === null || longitude === null) {
    return errorResponse(400, 'validation_failed', 'Нужны координаты: lat от −90 до 90 и lon от −180 до 180.');
  }

  const result = await reverseGeocode(latitude, longitude);
  if (result === null) {
    return errorResponse(502, 'geocode_unavailable', 'Адрес не определён — укажите координаты словами.');
  }

  return new Response(JSON.stringify(result), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
