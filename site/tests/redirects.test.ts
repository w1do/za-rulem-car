import { describe, expect, it, vi } from 'vitest';
import { canonicalRedirect, legacyRedirect, redirectLocation, trailingSlashRedirect } from '../src/lib/redirects';
import { onRequest } from '../src/middleware';

const SITE_URL = 'https://za-rulem.org';

function run(url: string): Promise<Response> {
  const context = {
    url: new URL(url),
    redirect: (location: string, status = 302) => new Response(null, { status, headers: { Location: location } }),
  };
  const next = vi.fn(() => Promise.resolve(new Response('ok', { status: 200 })));
  const handler = onRequest as unknown as (context: unknown, next: () => Promise<Response>) => Promise<Response>;
  return Promise.resolve(handler(context, next));
}

describe('переносы со старого сайта', () => {
  it('участок трассы уходит на страницу трассы', () => {
    expect(legacyRedirect('/route/m-1/mozhaysk-gagarin')).toBe('/route/m-1');
    expect(legacyRedirect('/route/a-147/sochi-adler')).toBe('/route/a-147');
  });

  it('городской каталог АЗС уходит на дорогие заправки', () => {
    expect(legacyRedirect('/moscow/azs')).toBe('/moscow/azs/dorogie-zapravki');
  });

  it('городская страница «о сервисе» уходит на общую', () => {
    expect(legacyRedirect('/moscow/about')).toBe('/about');
  });

  it('не трогает живые адреса', () => {
    expect(legacyRedirect('/moscow/azs/dorogie-zapravki')).toBeNull();
    expect(legacyRedirect('/queue')).toBeNull();
    expect(legacyRedirect('/route/m-1')).toBeNull();
    expect(legacyRedirect('/moscow/queue')).toBeNull();
    expect(legacyRedirect('/about')).toBeNull();
  });
});

describe('middleware одного 301', () => {
  it('переносит участок трассы одним переходом', async () => {
    const response = await run('https://za-rulem.org/route/m-4/klin-tver');
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/route/m-4');
  });

  it('городской каталог АЗС со слэшем уходит сразу на конечный адрес', async () => {
    const response = await run('https://za-rulem.org/moscow/azs/');
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/moscow/azs/dorogie-zapravki');
  });

  it('городская страница «о сервисе» со слэшем не даёт цепочки', async () => {
    const response = await run('https://za-rulem.org/moscow/about/');
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/about');
  });

  it('сохраняет query при переносе', async () => {
    const response = await run('https://za-rulem.org/moscow/azs?utm_source=yandex');
    expect(response.headers.get('Location')).toBe('/moscow/azs/dorogie-zapravki?utm_source=yandex');
  });

  it('проверяет, что цель переноса уже каноническая', async () => {
    expect(trailingSlashRedirect(new URL('https://za-rulem.org/moscow/azs/dorogie-zapravki'))).toBeNull();
    expect(canonicalRedirect(new URL('https://za-rulem.org/moscow/about'))).toBe('/about');
  });

  it('не редиректит живые страницы', async () => {
    for (const url of ['/', '/queue', '/calculator', '/drivers', '/contacts', '/azs', '/chats', '/moscow/queue']) {
      const response = await run(`https://za-rulem.org${url}`);
      expect(response.status, url).toBe(200);
    }
  });
});

describe('Location редиректа — путь на сайте', () => {
  it('оставляет путь с query как есть', () => {
    expect(redirectLocation('/moscow?utm_source=yandex', SITE_URL)).toBe('/moscow?utm_source=yandex');
  });

  it('сводит абсолютный адрес с внутренним хостом к пути', () => {
    expect(redirectLocation('http://127.0.0.1:4394/moscow/?page=2', SITE_URL)).toBe('/moscow?page=2');
  });

  it('сводит абсолютный адрес на SITE_URL к пути', () => {
    expect(redirectLocation('https://za-rulem.org/route/m-4', SITE_URL)).toBe('/route/m-4');
  });

  it('не отдаёт внутренний хост в Location за запросом', async () => {
    const response = await run('http://127.0.0.1:4394/moscow/');
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/moscow');
  });
});
