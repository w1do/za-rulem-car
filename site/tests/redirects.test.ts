import { describe, expect, it, vi } from 'vitest';
import {
  canonicalRedirect,
  legacyBlogPostTarget,
  legacyRedirect,
  redirectLocation,
  trailingSlashRedirect,
} from '../src/lib/redirects';
import { onRequest } from '../src/middleware';

const SITE_URL = 'https://za-rulem.org';

function run(url: string): Promise<Response> {
  const context = {
    url: new URL(url),
    locals: {} as Record<string, unknown>,
    cookies: { get: () => undefined, set: () => undefined },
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

  it('старая статья блога уходит на тематически близкий живой пост', () => {
    expect(legacyBlogPostTarget('pochemu-ne-zavoditsya-avto-v-moroz')).toBe(
      'pochemu-mashina-ne-zavoditsya-v-minus-30',
    );
    expect(legacyBlogPostTarget('gde-nayti-benzin-ocheredi-2026')).toBe(
      'ocheredi-na-azs-kak-ne-poteryat-vremya',
    );
    expect(legacyBlogPostTarget('kak-vybrat-akkumulyator')).toBe('kak-podgotovit-mashinu-k-morozam');
    expect(legacyBlogPostTarget('zhivaya-statya-2026')).toBeNull();
  });

  it('адрес статьи разбирает страница `/blog/{slug}`: финальный адрес зависит от рубрики CMS', () => {
    expect(legacyRedirect('/blog/pochemu-ne-zavoditsya-avto-v-moroz')).toBeNull();
    expect(legacyRedirect('/blog/pochemu-mashina-ne-zavoditsya-v-minus-30')).toBeNull();
  });

  it('профиль водителя старого сайта уходит в каталог водителей города', () => {
    expect(legacyRedirect('/drivers/tver/binzin/boris')).toBe('/tver/drivers');
    expect(legacyRedirect('/drivers/ulan-ude/binzin/viktor')).toBe('/ulan-ude/drivers');
  });

  it('городские копии хабов уходят на общие страницы', () => {
    expect(legacyRedirect('/vladivostok/avtopomoshch')).toBe('/avtopomoshch');
    expect(legacyRedirect('/penza/avtopomoshch')).toBe('/avtopomoshch');
    expect(legacyRedirect('/novotroitsk/partners')).toBe('/partners');
  });

  it('удалённые страницы без города уходят на живые разделы', () => {
    expect(legacyRedirect('/chat-voditeley')).toBe('/chat');
    expect(legacyRedirect('/ochered-na-azs')).toBe('/queue');
    expect(legacyRedirect('/services/tehpomosch/otogrev-avto')).toBe(
      '/ekaterinburg/services/tehpomosch/otogrev-avto',
    );
    expect(legacyRedirect('/podbor-avtomobiley-iz-vladivostoka')).toBe('/partners');
    expect(legacyRedirect('/podbor-kontraktnyh-zapchastey-iz-vladivostoka')).toBe('/partners/zapchasti-dlya-to');
    expect(legacyRedirect('/avtotovary/pokupka-avto/samye-krutye-tachki-v-mire.html')).toBe('/blog');
  });

  it('не трогает живые адреса', () => {
    expect(legacyRedirect('/moscow/azs/dorogie-zapravki')).toBeNull();
    expect(legacyRedirect('/queue')).toBeNull();
    expect(legacyRedirect('/route/m-1')).toBeNull();
    expect(legacyRedirect('/moscow/queue')).toBeNull();
    expect(legacyRedirect('/about')).toBeNull();
    expect(legacyRedirect('/tver/drivers')).toBeNull();
    expect(legacyRedirect('/blog/pochemu-mashina-ne-zavoditsya-v-minus-30')).toBeNull();
    expect(legacyRedirect('/partners/zapchasti-dlya-to')).toBeNull();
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
