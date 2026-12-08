import { describe, expect, it } from 'vitest';
import { createCmsClient } from '../src/lib/cms/client';
import { CmsError, CmsNotFoundError } from '../src/lib/cms/errors';
import { makeCity, makeEntry, makePost } from './fixtures/cms';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function makeFetch(handler: (url: URL, index: number) => Response) {
  const calls: URL[] = [];
  const requestHeaders: Headers[] = [];
  const impl: typeof fetch = (input, init) => {
    const url = new URL(String(input));
    calls.push(url);
    requestHeaders.push(new Headers(init?.headers));
    return Promise.resolve(handler(url, calls.length - 1));
  };
  return { impl, calls, requestHeaders };
}

const options = { baseUrl: 'https://cms.example.ru/', apiKey: 'test-key' };

describe('клиент публичного read-API CMS', () => {
  it('читает конверт data и meta, шлёт X-Api-Key', async () => {
    const entry = makeEntry('services', 'prikurit-avto', { name: 'Прикурить авто' });
    const { impl, calls, requestHeaders } = makeFetch(() =>
      json({ data: [entry], meta: { per_page: 25, current_page: 1, last_page: 1, total: 1 } }),
    );
    const client = createCmsClient({ ...options, fetchImpl: impl });

    const response = await client.entries('services', { page: 1, perPage: 48 });

    expect(response.data).toHaveLength(1);
    expect(response.meta?.total).toBe(1);
    expect(calls[0]?.toString()).toBe(
      'https://cms.example.ru/api/v1/content/collections/services/entries?page=1&per_page=48',
    );
    expect(requestHeaders[0]?.get('X-Api-Key')).toBe('test-key');
    expect(requestHeaders[0]?.get('Accept')).toBe('application/json');
  });

  it('отдаёт 404 как CmsNotFoundError с кодом и trace_id', async () => {
    const { impl } = makeFetch(() =>
      json({ error: { code: 'not_found', message: 'Not found.', details: [], trace_id: 'trace-1' } }, 404),
    );
    const client = createCmsClient({ ...options, fetchImpl: impl });

    const error = await client.entry('services', 'missing').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(CmsNotFoundError);
    expect(error).toBeInstanceOf(CmsError);
    const cmsError = error as CmsError;
    expect(cmsError.status).toBe(404);
    expect(cmsError.code).toBe('not_found');
    expect(cmsError.traceId).toBe('trace-1');
  });

  it('повторяет запрос один раз при 5xx', async () => {
    const entry = makeEntry('services', 'prikurit-avto', { name: 'Прикурить авто' });
    const { impl, calls } = makeFetch((_url, index) =>
      index === 0 ? json({ error: { code: 'internal', message: 'boom' } }, 500) : json({ data: entry }),
    );
    const client = createCmsClient({ ...options, fetchImpl: impl });

    const response = await client.entry('services', 'prikurit-avto');

    expect(response.slug).toBe('prikurit-avto');
    expect(calls).toHaveLength(2);
  });

  it('после второго 5xx отдаёт CmsError', async () => {
    const { impl, calls } = makeFetch(() => json({ error: { code: 'internal', message: 'boom' } }, 503));
    const client = createCmsClient({ ...options, fetchImpl: impl });

    const error = await client.entry('services', 'prikurit-avto').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(CmsError);
    expect((error as CmsError).status).toBe(503);
    expect((error as CmsError).code).toBe('internal');
    expect(calls).toHaveLength(2);
  });

  it('не ретраит 401 и отдаёт код из конверта', async () => {
    const { impl, calls } = makeFetch(() => json({ error: { code: 'unauthorized', message: 'Нет ключа' } }, 401));
    const client = createCmsClient({ ...options, fetchImpl: impl });

    const error = await client.cities().catch((caught: unknown) => caught);

    expect((error as CmsError).code).toBe('unauthorized');
    expect(calls).toHaveLength(1);
  });

  it('превращает таймаут в CmsError(code=timeout)', async () => {
    const impl: typeof fetch = (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(Object.assign(new Error('aborted'), { name: 'AbortError' }));
        });
      });
    const client = createCmsClient({ ...options, fetchImpl: impl, timeoutMs: 5 });

    const error = await client.cities().catch((caught: unknown) => caught);

    expect((error as CmsError).code).toBe('timeout');
  });

  it('считает ответ без data невалидным', async () => {
    const { impl } = makeFetch(() => json({ items: [] }));
    const client = createCmsClient({ ...options, fetchImpl: impl });

    const error = await client.cities().catch((caught: unknown) => caught);

    expect((error as CmsError).code).toBe('invalid_response');
  });

  it('кэширует ответы CMS на TTL', async () => {
    let now = 1_000;
    const { impl, calls } = makeFetch(() => json({ data: [makeCity('moscow', 'Москва', 13_000_000)] }));
    const client = createCmsClient({
      ...options,
      fetchImpl: impl,
      cacheTtlMs: 1_000,
      now: () => now,
    });

    await client.cities();
    await client.cities();
    expect(calls).toHaveLength(1);

    now += 1_500;
    await client.cities();
    expect(calls).toHaveLength(2);
  });

  it('листает все страницы коллекции', async () => {
    const { impl, calls } = makeFetch((url) => {
      const page = Number(url.searchParams.get('page') ?? '1');
      const entry = makeEntry('services', `service-${page}`, { name: `Услуга ${page}` });
      return json({ data: [entry], meta: { per_page: 48, current_page: page, last_page: 2, total: 2 } });
    });
    const client = createCmsClient({ ...options, fetchImpl: impl });

    const entries = await client.allEntries('services');

    expect(entries.map((item) => item.slug)).toEqual(['service-1', 'service-2']);
    expect(calls).toHaveLength(2);
  });

  it('читает посты и города в своих конвертах', async () => {
    const { impl } = makeFetch((url) => {
      if (url.pathname.endsWith('/posts')) {
        return json({ data: [makePost('hello', 'Hello')], meta: { per_page: 25, next_cursor: null, prev_cursor: null } });
      }
      return json({ data: [makeCity('kazan', 'Казань', 1_257_341)] });
    });
    const client = createCmsClient({ ...options, fetchImpl: impl });

    const posts = await client.posts();
    const cities = await client.cities();

    expect(posts.data[0]?.slug).toBe('hello');
    expect(cities[0]?.slug).toBe('kazan');
  });

  it('листает справочник городов по мете pagination', async () => {
    const { impl, calls } = makeFetch((url) => {
      const page = Number(url.searchParams.get('page') ?? '1');
      return json({
        data: [makeCity(`city-${page}`, `Город ${page}`, page)],
        meta: { per_page: 100, current_page: page, last_page: 3, total: 3 },
      });
    });
    const client = createCmsClient({ ...options, fetchImpl: impl });

    const cities = await client.cities();

    expect(cities.map((city) => city.slug)).toEqual(['city-1', 'city-2', 'city-3']);
    expect(calls.map((url) => url.searchParams.get('page'))).toEqual(['1', '2', '3']);
    expect(calls.every((url) => url.searchParams.get('per_page') === '100')).toBe(true);
  });

  it('читает справочник городов одной страницей, если meta нет', async () => {
    const { impl, calls } = makeFetch(() => json({ data: [makeCity('moscow', 'Москва', 13_000_000)] }));
    const client = createCmsClient({ ...options, fetchImpl: impl });

    const cities = await client.cities();

    expect(cities).toHaveLength(1);
    expect(calls).toHaveLength(1);
  });

  it('кеширует каждую страницу справочника городов', async () => {
    const { impl, calls } = makeFetch((url) => {
      const page = Number(url.searchParams.get('page') ?? '1');
      return json({
        data: [makeCity(`city-${page}`, `Город ${page}`, page)],
        meta: { per_page: 100, current_page: page, last_page: 2, total: 2 },
      });
    });
    const client = createCmsClient({ ...options, fetchImpl: impl, cacheTtlMs: 60_000 });

    await client.cities();
    await client.cities();

    expect(calls).toHaveLength(2);
  });

  it('возвращает null для resolve на 404', async () => {
    const { impl } = makeFetch(() => json({ error: { code: 'not_found', message: 'Not found.' } }, 404));
    const client = createCmsClient({ ...options, fetchImpl: impl });

    await expect(client.resolve('/blog/missing')).resolves.toBeNull();
  });
});
