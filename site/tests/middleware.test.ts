import { describe, expect, it, vi } from 'vitest';
import type { City } from '../src/lib/cms/types';
import type * as CityContextModule from '../src/lib/city-context';
import { resolveCity } from '../src/lib/city-context';
import { onRequest } from '../src/middleware';

/**
 * Справочник городов подменяем: middleware иначе пойдёт в CMS за списком
 * городов, а тест проверяет только резолв города и cookie.
 */
const fixture = vi.hoisted(() => ({
  cities: [] as readonly City[],
}));

vi.mock('../src/lib/city-context', async (importOriginal) => {
  const actual = await importOriginal<typeof CityContextModule>();
  return { ...actual, cityCatalog: (): Promise<readonly City[]> => Promise.resolve(fixture.cities) };
});

function city(id: number, slug: string, name: string, regionName: string | null = null): City {
  return {
    id,
    name,
    slug,
    region_name: regionName,
    federal_district: null,
    population: null,
    latitude: null,
    longitude: null,
    path: null,
    url: null,
    seo: null,
  };
}

fixture.cities = [city(1007, 'tyumen', 'Тюмень', 'Тюменская область'), city(590, 'moscow', 'Москва')];

interface RunResult {
  readonly response: Response;
  readonly locals: Record<string, unknown>;
  readonly cookies: readonly { name: string; value: string; options: Record<string, unknown> }[];
}

function cookieValue(header: string | undefined, name: string): string | null {
  if (header === undefined) return null;
  for (const pair of header.split(';')) {
    const [key, value] = pair.trim().split('=');
    if (key === name) return value ?? '';
  }
  return null;
}

async function run(url: string, cookieHeader?: string): Promise<RunResult> {
  const cookies: { name: string; value: string; options: Record<string, unknown> }[] = [];
  const locals: Record<string, unknown> = {};
  const context = {
    url: new URL(url),
    request: new Request(url, cookieHeader === undefined ? {} : { headers: { cookie: cookieHeader } }),
    locals,
    cookies: {
      get: (name: string) => {
        const value = cookieValue(cookieHeader, name);
        return value === null ? undefined : { value };
      },
      set: (name: string, value: string, options: Record<string, unknown>) => {
        cookies.push({ name, value, options });
      },
    },
    redirect: (location: string, status = 302) => new Response(null, { status, headers: { Location: location } }),
  };
  const next = vi.fn(() => Promise.resolve(new Response('ok', { status: 200 })));
  const handler = onRequest as unknown as (context: unknown, next: () => Promise<Response>) => Promise<Response>;
  const response = await handler(context, next);
  return { response, locals, cookies };
}

describe('middleware завершающего слэша', () => {
  it('редиректит путь со слэшем одним 301 на форму без слэша', async () => {
    const { response } = await run('https://za-rulem.org/blog/');
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/blog');
  });

  it('сохраняет query-строку', async () => {
    const { response } = await run('https://za-rulem.org/moscow/services/?utm_source=yandex&page=2');
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/moscow/services?utm_source=yandex&page=2');
  });

  it('не трогает корень', async () => {
    const { response } = await run('https://za-rulem.org/');
    expect(response.status).toBe(200);
  });

  it('не трогает канонический адрес', async () => {
    const { response } = await run('https://za-rulem.org/blog');
    expect(response.status).toBe(200);
  });

  it('схлопывает несколько слэшей в один редирект', async () => {
    const slash = await run('https://za-rulem.org/toplivnye-karty//');
    expect(slash.response.headers.get('Location')).toBe('/toplivnye-karty');
    const root = await run('https://za-rulem.org//');
    expect(root.response.status).toBe(301);
    expect(root.response.headers.get('Location')).toBe('/');
  });

  it('на 301 город не записывает cookie', async () => {
    const { cookies } = await run('https://za-rulem.org/tyumen/');
    expect(cookies).toEqual([]);
  });
});

describe('middleware города', () => {
  it('определяет город по первому сегменту адреса и ставит cookie', async () => {
    const { locals, cookies } = await run('https://za-rulem.org/tyumen');
    expect(locals['city']).toEqual({ slug: 'tyumen', name: 'Тюмень' });
    expect(cookies).toHaveLength(1);
    expect(cookies[0]).toMatchObject({
      name: 'zr_city',
      value: 'tyumen',
      options: { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 31_536_000 },
    });
  });

  it('не ставит cookie повторно, когда город в адресе уже сохранён', async () => {
    const { locals, cookies } = await run('https://za-rulem.org/tyumen/services', 'zr_city=tyumen');
    expect(locals['city']).toEqual({ slug: 'tyumen', name: 'Тюмень' });
    expect(cookies).toEqual([]);
  });

  it('меняет cookie при переходе в другой город', async () => {
    const { locals, cookies } = await run('https://za-rulem.org/moscow', 'zr_city=tyumen');
    expect(locals['city']).toEqual({ slug: 'moscow', name: 'Москва' });
    expect(cookies.map((item) => item.value)).toEqual(['moscow']);
  });

  it('берёт город из cookie на нейтральной странице и не ставит cookie заново', async () => {
    const { locals, cookies } = await run('https://za-rulem.org/', 'zr_city=tyumen');
    expect(locals['city']).toEqual({ slug: 'tyumen', name: 'Тюмень' });
    expect(cookies).toEqual([]);
  });

  it('неизвестный слаг в адресе не даёт города и не оставляет cookie', async () => {
    const { locals, cookies } = await run('https://za-rulem.org/no-such-city');
    expect(locals['city']).toBeNull();
    expect(cookies).toEqual([]);
  });

  it('мусор в cookie игнорируется', async () => {
    const { locals, cookies } = await run('https://za-rulem.org/blog', 'zr_city=<script>');
    expect(locals['city']).toBeNull();
    expect(cookies).toEqual([]);
  });

  it('нейтральная страница без cookie остаётся без города', async () => {
    const { locals, cookies } = await run('https://za-rulem.org/blog');
    expect(locals['city']).toBeNull();
    expect(cookies).toEqual([]);
  });
});

describe('резолв города', () => {
  const cities = [city(1007, 'tyumen', 'Тюмень', 'Тюменская область'), city(590, 'moscow', 'Москва')];

  it('адрес главнее cookie', () => {
    expect(resolveCity(cities, '/moscow/services', 'tyumen')).toEqual({
      city: { slug: 'moscow', name: 'Москва' },
      remember: { slug: 'moscow', name: 'Москва' },
    });
  });

  it('без городского сегмента берёт cookie', () => {
    expect(resolveCity(cities, '/voprosy', 'tyumen')).toEqual({
      city: { slug: 'tyumen', name: 'Тюмень' },
      remember: null,
    });
  });

  it('неизвестный слаг в cookie игнорируется', () => {
    expect(resolveCity(cities, '/', 'atlantis')).toEqual({ city: null, remember: null });
  });
});
