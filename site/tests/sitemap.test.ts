import { describe, expect, it } from 'vitest';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import type { Page } from '../src/lib/cms/types';
import {
  collectSitemapEntries,
  renderRobots,
  renderSitemapIndex,
  renderSitemapUrlset,
  sitemapPageLocations,
  splitSitemapPages,
} from '../src/lib/sitemap';
import { makeCategory, makeCity, makeEntry, makePost } from './fixtures/cms';

const SITE_URL = 'https://za-rulem.org';

function content(): SiteContent {
  const base = emptySiteContent();
  return {
    ...base,
    services: [
      makeEntry('services', 'prikurit-avto', { name: 'Прикурить авто', parent_slug: 'tehpomosch' }),
      makeEntry('services', 'podvoz-benzina', { name: 'Подвоз бензина', parent_slug: 'toplivo' }),
    ],
    serviceCity: [
      makeEntry('service-city', 'moscow-prikurit-avto', { service: 'prikurit-avto', city: 'moscow' }),
      makeEntry('service-city', 'moscow-podvoz-benzina', {
        service: 'podvoz-benzina',
        city: 'moscow',
        seo_noindex: true,
      }),
    ],
    fuelTypes: [makeEntry('fuel-types', 'ai92', { name: 'АИ-92' })],
    fuelCards: [
      makeEntry('fuel-cards', 'rosneft', { name: 'Роснефть', kind: 'station', price_page_enabled: true }),
      makeEntry('fuel-cards', 'lukoil', { name: 'Лукойл', kind: 'station', price_page_enabled: false }),
      makeEntry('fuel-cards', 'irbis', { name: 'Ирбис', kind: 'card' }),
    ],
    roads: [makeEntry('roads', 'm-8', { code: 'm-8' })],
    faq: [makeEntry('faq', 'dostavka-topliva', { question: 'Можно ли заказать бензин на дом?' })],
    partners: [makeEntry('partners', 'partner-1', { name: 'Партнёр' })],
    cases: [makeEntry('cases', 'case-1', { name: 'Кейс' })],
    cities: [makeCity('moscow', 'Москва', 13_010_112), makeCity('yekaterinburg', 'Екатеринбург', 1_544_000)],
    categories: [makeCategory(20, 'toplivo'), makeCategory(23, 'trassy')],
    posts: [
      makePost('kak-prikurit-avtomobil', 'Как прикурить автомобиль'),
      makePost('m-4', 'Бензин на трассе М-4', { categories: [23] }),
    ],
  };
}

describe('sitemap из опубликованных данных CMS', () => {
  const entries = collectSitemapEntries(content(), SITE_URL);
  const locations = entries.map((item) => item.loc);

  it('включает статические хабы и городские хабы', () => {
    expect(locations).toEqual(
      expect.arrayContaining([
        `${SITE_URL}/`,
        `${SITE_URL}/goroda`,
        `${SITE_URL}/blog`,
        `${SITE_URL}/voprosy`,
        `${SITE_URL}/partners`,
        `${SITE_URL}/moscow`,
        `${SITE_URL}/ekaterinburg`,
        `${SITE_URL}/moscow/services`,
        `${SITE_URL}/moscow/services/tehpomosch`,
        `${SITE_URL}/moscow/ceny-na-benzin`,
      ]),
    );
  });

  it('строит адреса услуг, топлива, трасс, FAQ и статей через реестр маршрутов', () => {
    expect(locations).toEqual(
      expect.arrayContaining([
        `${SITE_URL}/moscow/services/tehpomosch/prikurit-avto`,
        `${SITE_URL}/moscow/ceny-na-benzin/ai92`,
        `${SITE_URL}/toplivnye-karty/rosneft`,
        `${SITE_URL}/ceny-na-benzin/rosneft`,
        `${SITE_URL}/ceny-na-benzin/lukoil`,
        `${SITE_URL}/moscow/ceny-na-benzin/rosneft`,
        `${SITE_URL}/route/m-8`,
        `${SITE_URL}/blog/trassy/m-8`,
        `${SITE_URL}/voprosy/dostavka-topliva`,
        `${SITE_URL}/partners/partner-1`,
        `${SITE_URL}/cases/case-1`,
        `${SITE_URL}/blog/kak-prikurit-avtomobil`,
        `${SITE_URL}/blog/trassy/m-4`,
      ]),
    );
  });

  it('не включает закрытые страницы', () => {
    expect(locations).not.toContain(`${SITE_URL}/moscow/ceny-na-benzin/lukoil`);
    expect(locations).not.toContain(`${SITE_URL}/moscow/ceny-na-benzin/irbis`);
    expect(locations).not.toContain(`${SITE_URL}/blog/m-4`);
    expect(locations).not.toContain(`${SITE_URL}/moscow/services/toplivo/podvoz-benzina`);
  });

  it('не дублирует адреса', () => {
    expect(new Set(locations).size).toBe(locations.length);
  });

  it('держит чаты в карте, пока чат работает', () => {
    expect(locations).toEqual(
      expect.arrayContaining([`${SITE_URL}/chat`, `${SITE_URL}/moscow/chat-voditeley`]),
    );
  });

  it('без чата не отдаёт закрытые чаты: они в noindex', () => {
    const closed = collectSitemapEntries(content(), SITE_URL, [], { chatEnabled: false }).map((item) => item.loc);
    expect(closed).not.toContain(`${SITE_URL}/chat`);
    expect(closed).not.toContain(`${SITE_URL}/moscow/chat-voditeley`);
    expect(closed).not.toContain(`${SITE_URL}/moscow/chat-voditeley/ai92`);
    expect(closed).toEqual(expect.arrayContaining([`${SITE_URL}/moscow`, `${SITE_URL}/chats`]));
  });

  it('на пустом контенте отдаёт только статические хабы', () => {
    const empty = collectSitemapEntries(emptySiteContent(), SITE_URL);
    expect(empty.length).toBeGreaterThan(0);
    expect(empty.every((item) => item.loc.startsWith(`${SITE_URL}/`))).toBe(true);
  });

  it('рендерит urlset и режет большие наборы на страницы', () => {
    const xml = renderSitemapUrlset([{ loc: `${SITE_URL}/moscow` }]);
    expect(xml).toContain('<loc>https://za-rulem.org/moscow</loc>');
    expect(splitSitemapPages(Array.from({ length: 5001 }, (_, index) => index))).toHaveLength(2);
  });
});

function cmsPage(slug: string, path: string): Page {
  return {
    id: 1,
    title: slug,
    slug,
    body: 'текст',
    locale: 'ru',
    status: 'published',
    published_at: '2026-12-08T09:00:00+00:00',
    is_index: true,
    path,
    url: null,
    seo: null,
  };
}

describe('адрес страницы CMS в sitemap', () => {
  it('берётся из маршрута сайта, а не из пути CMS', () => {
    const entries = collectSitemapEntries(content(), SITE_URL, [cmsPage('about', '/docs/about')]);
    const locations = entries.map((item) => item.loc);
    expect(locations).toContain(`${SITE_URL}/about`);
    expect(locations.some((loc) => loc.includes('/docs/'))).toBe(false);
  });
});

describe('индекс карты сайта', () => {
  it('ссылается на страницы адресов, а не на отдельные URL', () => {
    const xml = renderSitemapIndex(sitemapPageLocations(3250, SITE_URL));
    expect(xml).toContain('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain(`<loc>${SITE_URL}/sitemap-1.xml</loc>`);
    expect(xml).not.toContain('<url>');
  });

  it('делит индекс по страницам sitemap', () => {
    expect(sitemapPageLocations(0, SITE_URL)).toEqual([`${SITE_URL}/sitemap-1.xml`]);
    expect(sitemapPageLocations(5001, SITE_URL)).toEqual([
      `${SITE_URL}/sitemap-1.xml`,
      `${SITE_URL}/sitemap-2.xml`,
    ]);
  });
});

describe('robots.txt', () => {
  it('указывает карту по адресу живого сайта', () => {
    const robots = renderRobots(SITE_URL, false);
    expect(robots).toContain('Sitemap: https://za-rulem.org/sitemap-index.xml');
    expect(robots).toContain('Allow: /');
  });

  it('закрывает сайт при SITE_NOINDEX', () => {
    expect(renderRobots(SITE_URL, true)).toContain('Disallow: /');
  });
});
