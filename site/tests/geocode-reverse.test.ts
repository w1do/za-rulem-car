import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GET,
  clearGeocodeCache,
  geocodeCacheKey,
  reverseGeocode,
} from '../src/pages/api/geocode/reverse';

/**
 * Обратное геокодирование: валидация координат, ответ Nominatim, суточный кэш
 * в памяти (ключ — координаты до четвёртого знака) и отказ внешнего сервиса.
 * Внешний запрос подменяется, поэтому тест не ходит в сеть.
 */

const ENDPOINT = 'https://za-rulem.org/api/geocode/reverse';

const NOMINATIM = {
  display_name: 'Ленинградское шоссе, 10, Москва, Россия',
  address: { road: 'Ленинградское шоссе', city: 'Москва' },
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function call(query: string): Promise<Response> {
  const handler = GET as unknown as (context: { url: URL }) => Promise<Response>;
  return handler({ url: new URL(`${ENDPOINT}${query}`) });
}

function stubNominatim(body: unknown, status = 200): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(() => Promise.resolve(json(body, status)));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => {
  clearGeocodeCache();
  vi.unstubAllGlobals();
});

afterEach(() => {
  clearGeocodeCache();
  vi.unstubAllGlobals();
});

describe('валидация координат', () => {
  it('без lat и lon отвечает 400', async () => {
    const response = await call('');
    expect(response.status).toBe(400);
    const payload = (await response.json()) as { error: { code: string } };
    expect(payload.error.code).toBe('validation_failed');
  });

  it('отвергает координаты вне диапазона и мусор', async () => {
    expect((await call('?lat=100&lon=37')).status).toBe(400);
    expect((await call('?lat=55&lon=200')).status).toBe(400);
    expect((await call('?lat=abc&lon=37')).status).toBe(400);
    expect((await call('?lat=&lon=')).status).toBe(400);
  });
});

describe('ответ Nominatim', () => {
  it('отдаёт адрес и город, спрашивает с русской локалью и своим User-Agent', async () => {
    const fetchMock = stubNominatim(NOMINATIM);

    const response = await call('?lat=55.7558&lon=37.6173');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      address: 'Ленинградское шоссе, 10, Москва, Россия',
      city: 'Москва',
    });
    expect(response.headers.get('cache-control')).toContain('max-age');

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('nominatim.openstreetmap.org/reverse');
    expect(url).toContain('format=jsonv2');
    expect(url).toContain('accept-language=ru');
    expect(url).toContain('lat=55.755800');
    const headers = init.headers as Record<string, string>;
    expect(headers['User-Agent']).toContain('za-rulem.org');
  });

  it('без display_name и при отказе сервиса отвечает 502', async () => {
    stubNominatim({ error: 'unable to geocode' });
    expect((await call('?lat=55.75&lon=37.61')).status).toBe(502);

    clearGeocodeCache();
    stubNominatim({}, 500);
    const response = await call('?lat=55.74&lon=37.62');
    expect(response.status).toBe(502);
    const payload = (await response.json()) as { error: { code: string } };
    expect(payload.error.code).toBe('geocode_unavailable');
  });
});

describe('кэш ответов', () => {
  it('ключ округляет координаты до четвёртого знака', () => {
    expect(geocodeCacheKey(55.75581, 37.61731)).toBe('55.7558,37.6173');
    expect(geocodeCacheKey(55.75584, 37.61734)).toBe(geocodeCacheKey(55.75581, 37.61731));
  });

  it('повторный запрос той же точки не идёт в сеть', async () => {
    const fetchMock = stubNominatim(NOMINATIM);

    expect((await call('?lat=55.75581&lon=37.61731')).status).toBe(200);
    expect((await call('?lat=55.75583&lon=37.61733')).status).toBe(200);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('другая точка запрашивается заново, отказ не кэшируется', async () => {
    const fetchMock = vi.fn();
    fetchMock.mockResolvedValueOnce(json({}, 502));
    fetchMock.mockResolvedValue(json(NOMINATIM));
    vi.stubGlobal('fetch', fetchMock);

    expect((await call('?lat=55.75&lon=37.61')).status).toBe(502);
    expect((await call('?lat=55.76&lon=37.62')).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('одновременные запросы одной точки делят один вызов внешнего сервиса', async () => {
    const fetchMock = stubNominatim(NOMINATIM);

    const [first, second] = await Promise.all([
      call('?lat=55.7558&lon=37.6173'),
      call('?lat=55.7558&lon=37.6173'),
    ]);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('таймаут внешнего сервиса', () => {
  it('зависший запрос обрывается по таймауту и даёт null', async () => {
    const hanging = ((_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('aborted', 'AbortError'));
        });
      })) as unknown as typeof fetch;

    const result = await reverseGeocode(55.7558, 37.6173, { fetchImpl: hanging, timeoutMs: 20 });

    expect(result).toBeNull();
  });
});
