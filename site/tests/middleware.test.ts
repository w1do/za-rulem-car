import { describe, expect, it, vi } from 'vitest';
import { onRequest } from '../src/middleware';

function run(url: string): Promise<Response> {
  const context = {
    url: new URL(url),
    redirect: (location: string, status = 302) =>
      new Response(null, { status, headers: { Location: location } }),
  };
  const next = vi.fn(() => Promise.resolve(new Response('ok', { status: 200 })));
  const handler = onRequest as unknown as (context: unknown, next: () => Promise<Response>) => Promise<Response>;
  return Promise.resolve(handler(context, next)).then((response) => response);
}

describe('middleware завершающего слэша', () => {
  it('редиректит путь со слэшем одним 301 на форму без слэша', async () => {
    const response = await run('https://za-rulem.org/blog/');
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/blog');
  });

  it('сохраняет query-строку', async () => {
    const response = await run('https://za-rulem.org/moscow/services/?utm_source=yandex&page=2');
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/moscow/services?utm_source=yandex&page=2');
  });

  it('не трогает корень', async () => {
    const response = await run('https://za-rulem.org/');
    expect(response.status).toBe(200);
  });

  it('не трогает канонический адрес', async () => {
    const response = await run('https://za-rulem.org/blog');
    expect(response.status).toBe(200);
  });

  it('схлопывает несколько слэшей в один редирект', async () => {
    const slash = await run('https://za-rulem.org/toplivnye-karty//');
    expect(slash.headers.get('Location')).toBe('/toplivnye-karty');
    const root = await run('https://za-rulem.org//');
    expect(root.status).toBe(301);
    expect(root.headers.get('Location')).toBe('/');
  });
});
