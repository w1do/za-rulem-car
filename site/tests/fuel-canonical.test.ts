import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetCmsClient } from '../src/lib/cms';
import BrandHubPage from '../src/pages/ceny-na-benzin/[brand].astro';
import CityFuelPage from '../src/pages/[city]/ceny-na-benzin/[slug].astro';
import { json, renderPage, routeFetch } from './helpers/api-page';
import type { PageFetch } from './helpers/api-page';

/**
 * Canonical страниц цен: городская страница берёт значение CMS (глобальная
 * карта `/toplivnye-karty/{brand}`), бренд-хаб остаётся на своём адресе.
 * Предупреждений `[seo]` в лог не пишется: расхождение с маршрутом штатное.
 */

const CITY = {
  id: 1,
  name: 'Воронеж',
  slug: 'voronezh',
  region_name: 'Воронежская область',
  federal_district: 'Центральный',
  population: 1_057_681,
  latitude: '51.6608',
  longitude: '39.2003',
  path: null,
  url: null,
  seo: null,
};

const CARD = {
  id: 349,
  collection: 'fuel-cards',
  title: 'Татнефть',
  slug: 'tatneft',
  status: 'published',
  published_at: '2026-12-08T18:13:09+00:00',
  position: 0,
  values: {
    name: 'Татнефть',
    kind: 'station',
    price_page_enabled: true,
    description: 'Сеть АЗС Татнефть',
    body: '## Топливо\n\nЦены обновляют на стеле каждой заправки.',
    seo_canonical: 'https://za-rulem.org/toplivnye-karty/tatneft',
    seo_noindex: false,
  },
  path: null,
  url: null,
  seo_title: null,
  seo_description: null,
};

function cms(card: unknown = CARD): PageFetch {
  return routeFetch({
    '/api/v1/content/cities': () => json({ data: [CITY], meta: { last_page: 1 } }),
    '/api/v1/content/collections/fuel-types/entries': () =>
      json({ data: [], meta: { last_page: 1, current_page: 1, total: 0 } }),
    '/api/v1/content/collections/fuel-cards/entries': () =>
      json({ data: [card], meta: { last_page: 1, current_page: 1, total: 1 } }),
  });
}

function canonicalHref(html: string): string | null {
  const match = /<link rel="canonical" href="([^"]*)"/u.exec(html);
  return match?.[1] ?? null;
}

async function renderCityPage(card: unknown = CARD): Promise<{ html: string; warnings: string[] }> {
  const warnings: string[] = [];
  vi.spyOn(console, 'warn').mockImplementation((message: unknown) => {
    warnings.push(String(message));
  });
  resetCmsClient();
  const html = await renderPage(CityFuelPage, {
    url: 'https://za-rulem.org/voronezh/ceny-na-benzin/tatneft',
    params: { city: 'voronezh', slug: 'tatneft' },
    locals: { city: CITY },
    cmsBaseUrl: 'http://cms.test',
    fetch: cms(card),
  });
  return { html, warnings };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('canonical городской страницы цен', () => {
  it('отдаёт canonical глобальной карты из CMS', async () => {
    const { html } = await renderCityPage();
    expect(canonicalHref(html)).toMatch(/\/toplivnye-karty\/tatneft$/u);
  });

  it('строит canonical по маршруту, если значение CMS пусто', async () => {
    const card = { ...CARD, values: { ...CARD.values, seo_canonical: null } };
    const { html } = await renderCityPage(card);
    expect(canonicalHref(html)).toMatch(/\/voronezh\/ceny-na-benzin\/tatneft$/u);
  });

  it('не пишет в лог строки [seo]', async () => {
    const { warnings } = await renderCityPage();
    expect(warnings.filter((line) => line.includes('[seo]'))).toEqual([]);
  });
});

describe('canonical бренд-хаба /ceny-na-benzin/{brand}', () => {
  it('остаётся собственным адресом хаба, без строк [seo] в логе', async () => {
    const warnings: string[] = [];
    vi.spyOn(console, 'warn').mockImplementation((message: unknown) => {
      warnings.push(String(message));
    });
    resetCmsClient();
    const html = await renderPage(BrandHubPage, {
      url: 'https://za-rulem.org/ceny-na-benzin/tatneft',
      params: { brand: 'tatneft' },
      locals: { city: null },
      cmsBaseUrl: 'http://cms.test',
      fetch: cms(),
    });

    expect(canonicalHref(html)).toMatch(/\/ceny-na-benzin\/tatneft$/u);
    expect(warnings.filter((line) => line.includes('[seo]'))).toEqual([]);
  });
});
