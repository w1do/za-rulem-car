import { describe, expect, it } from 'vitest';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import type { FuelCardEntry } from '../src/lib/cms/collections';
import type { City, Page, SeoFields } from '../src/lib/cms/types';
import {
  hasNoindexRobots,
  isAzsKindIndexable,
  isBlogPostIndexable,
  isBlogRoadPageIndexable,
  isCityDriversIndexable,
  isCityFuelPricesHubIndexable,
  isCityHubIndexable,
  isCityQueuesHubIndexable,
  isCityServicesHubIndexable,
  isCmsPageIndexable,
  isFuelCardPageIndexable,
  isFuelPricePageIndexable,
  isRoadPageIndexable,
  isServiceGroupIndexable,
  metaRobots,
} from '../src/lib/indexability';
import { collectSitemapEntries } from '../src/lib/sitemap';
import { makeCategory, makeCity, makeEntry, makePost } from './fixtures/cms';

const SITE_URL = 'https://za-rulem.org';

const CLOSED_ROBOTS: SeoFields = {
  title: null,
  description: null,
  canonical: null,
  robots: 'noindex, follow',
  og_title: null,
  og_description: null,
  og_image: null,
};

function city(slug: string, extra: Partial<City> = {}): City {
  return { ...makeCity(slug, slug, 1000), ...extra };
}

function page(slug: string, extra: Partial<Page> = {}): Page {
  return {
    id: 1,
    title: slug,
    slug,
    body: 'текст',
    locale: 'ru',
    status: 'published',
    published_at: '2026-12-08T09:00:00+00:00',
    is_index: true,
    path: `/${slug}`,
    url: null,
    seo: null,
    ...extra,
  };
}

const moscow = city('moscow');
const kazan = city('kazan', { seo: CLOSED_ROBOTS });
const abdulino = city('abdulino');
const arkhangelsk = city('arkhangelsk');
const openFuel = makeEntry('fuel-types', 'ai92', { name: 'АИ-92' });
const closedFuel = makeEntry('fuel-types', 'dt', { name: 'ДТ', seo_noindex: true });
const openCard: FuelCardEntry = makeEntry('fuel-cards', 'rosneft', { name: 'Роснефть', kind: 'station', description: 'Сеть АЗС' });
const closedCard: FuelCardEntry = makeEntry('fuel-cards', 'zakrytaya', { name: 'Закрытая карта', description: 'Текст', seo_noindex: true });
const openRoad = makeEntry('roads', 'm-8', { code: 'm-8' });
const closedRoad = makeEntry('roads', 'm-7', { code: 'm-7', seo_noindex: true });
const openPost = makePost('kak-prikurit-avtomobil', 'Как прикурить автомобиль');
const hiddenPost = makePost('skrytaya-statya', 'Скрытая статья', { is_index: false });
const robotsPost = makePost('statya-s-robots', 'Статья с robots CMS', { seo: CLOSED_ROBOTS });
const trassyOpen = makePost('m-8', 'Бензин на М-8', { categories: [23] });
const trassyClosed = makePost('m-7', 'Бензин на М-7', { categories: [23] });
const openPage = page('about');
const draftPage = page('privacy-policy', { status: 'draft' });
const unindexedPage = page('terms', { is_index: false });
const robotsPage = page('testimonials', { seo: CLOSED_ROBOTS });

const content: SiteContent = {
  ...emptySiteContent(),
  cities: [moscow, kazan, abdulino, arkhangelsk],
  categories: [makeCategory(23, 'trassy')],
  fuelTypes: [openFuel, closedFuel],
  fuelCards: [openCard, closedCard],
  roads: [openRoad, closedRoad],
  posts: [openPost, hiddenPost, robotsPost, trassyOpen, trassyClosed],
};

const cmsPages: readonly Page[] = [openPage, draftPage, unindexedPage, robotsPage];
const locations = new Set(collectSitemapEntries(content, SITE_URL, cmsPages).map((item) => item.loc));
const inSitemap = (path: string): boolean => locations.has(`${SITE_URL}${path}`);

describe('карта сайта не содержит noindex', () => {
  it('рейтинги АЗС закрыты шаблоном', () => {
    expect(inSitemap('/moscow/azs/deshevye-zapravki')).toBe(false);
    expect(inSitemap('/moscow/azs/dorogie-zapravki')).toBe(false);
  });

  it('город с noindex в robots CMS в карту не попадает', () => {
    expect(inSitemap('/moscow')).toBe(true);
    expect(inSitemap('/kazan')).toBe(false);
    // Раздел услуг индексируется по реестру, robots города на него не влияет.
    expect(inSitemap('/abdulino/services')).toBe(true);
  });

  it('марка топлива с seo_noindex закрывает все городские страницы', () => {
    // Городских страниц марок топлива на старом сайте не было: реестр их не знает.
    expect(inSitemap('/moscow/ceny-na-benzin/ai92')).toBe(false);
    expect(inSitemap('/moscow/ceny-na-benzin/dt')).toBe(false);
  });

  it('топливная карта с seo_noindex закрывает свою страницу', () => {
    expect(inSitemap('/toplivnye-karty/rosneft')).toBe(true);
    expect(inSitemap('/toplivnye-karty/zakrytaya')).toBe(false);
  });

  it('трасса с seo_noindex закрывает страницу трассы и топливо на трассе', () => {
    expect(inSitemap('/route/m-8')).toBe(true);
    expect(inSitemap('/route/m-7')).toBe(false);
    expect(inSitemap('/blog/trassy/m-8')).toBe(true);
    expect(inSitemap('/blog/trassy/m-7')).toBe(false);
  });

  it('статьи с is_index=false и с noindex в robots CMS закрыты', () => {
    expect(inSitemap('/blog/kak-prikurit-avtomobil')).toBe(true);
    expect(inSitemap('/blog/skrytaya-statya')).toBe(false);
    expect(inSitemap('/blog/statya-s-robots')).toBe(false);
  });

  it('страницы CMS с черновиком, is_index=false и robots noindex закрыты', () => {
    expect(inSitemap('/about')).toBe(true);
    expect(inSitemap('/privacy-policy')).toBe(false);
    expect(inSitemap('/terms')).toBe(false);
    expect(inSitemap('/testimonials')).toBe(false);
  });
});

describe('robots шапки и наличие в карте совпадают', () => {
  const samples: readonly { readonly path: string; readonly robots: string | null }[] = [
    { path: '/moscow/azs/deshevye-zapravki', robots: metaRobots(isAzsKindIndexable()) },
    { path: '/moscow', robots: metaRobots(isCityHubIndexable(moscow), moscow.seo?.robots ?? null) },
    { path: '/kazan', robots: metaRobots(isCityHubIndexable(kazan), kazan.seo?.robots ?? null) },
    { path: '/moscow/services/toplivo', robots: metaRobots(isServiceGroupIndexable('moscow', 'toplivo')) },
    { path: '/moscow/services/tehpomosch', robots: metaRobots(isServiceGroupIndexable('moscow', 'tehpomosch')) },
    { path: '/abdulino/services', robots: metaRobots(isCityServicesHubIndexable('abdulino')) },
    { path: '/moscow/services', robots: metaRobots(isCityServicesHubIndexable('moscow')) },
    { path: '/moscow/ceny-na-benzin', robots: metaRobots(isCityFuelPricesHubIndexable('moscow')) },
    { path: '/arkhangelsk/ochered-na-azs', robots: metaRobots(isCityQueuesHubIndexable('arkhangelsk')) },
    { path: '/moscow/ochered-na-azs', robots: metaRobots(isCityQueuesHubIndexable('moscow')) },
    { path: '/abdulino/drivers', robots: metaRobots(isCityDriversIndexable('abdulino')) },
    { path: '/moscow/drivers', robots: metaRobots(isCityDriversIndexable('moscow')) },
    { path: '/moscow/ceny-na-benzin/ai92', robots: metaRobots(isFuelPricePageIndexable('moscow', { kind: 'fuel', entry: openFuel })) },
    { path: '/moscow/ceny-na-benzin/dt', robots: metaRobots(isFuelPricePageIndexable('moscow', { kind: 'fuel', entry: closedFuel })) },
    { path: '/moscow/ceny-na-benzin/rosneft', robots: metaRobots(isFuelPricePageIndexable('moscow', { kind: 'brand', entry: openCard })) },
    { path: '/moscow/ceny-na-benzin/zakrytaya', robots: metaRobots(isFuelPricePageIndexable('moscow', { kind: 'brand', entry: closedCard })) },
    { path: '/toplivnye-karty/rosneft', robots: metaRobots(isFuelCardPageIndexable(openCard)) },
    { path: '/toplivnye-karty/zakrytaya', robots: metaRobots(isFuelCardPageIndexable(closedCard)) },
    { path: '/route/m-8', robots: metaRobots(isRoadPageIndexable(openRoad)) },
    { path: '/route/m-7', robots: metaRobots(isRoadPageIndexable(closedRoad)) },
    { path: '/blog/kak-prikurit-avtomobil', robots: metaRobots(isBlogPostIndexable(openPost), openPost.seo?.robots ?? null) },
    { path: '/blog/skrytaya-statya', robots: metaRobots(isBlogPostIndexable(hiddenPost), hiddenPost.seo?.robots ?? null) },
    { path: '/blog/statya-s-robots', robots: metaRobots(isBlogPostIndexable(robotsPost), robotsPost.seo?.robots ?? null) },
    { path: '/blog/trassy/m-8', robots: metaRobots(isBlogRoadPageIndexable(trassyOpen, openRoad), trassyOpen.seo?.robots ?? null) },
    { path: '/blog/trassy/m-7', robots: metaRobots(isBlogRoadPageIndexable(trassyClosed, closedRoad), trassyClosed.seo?.robots ?? null) },
    { path: '/about', robots: metaRobots(isCmsPageIndexable(openPage), openPage.seo?.robots ?? null) },
    { path: '/privacy-policy', robots: metaRobots(isCmsPageIndexable(draftPage), draftPage.seo?.robots ?? null) },
    { path: '/terms', robots: metaRobots(isCmsPageIndexable(unindexedPage), unindexedPage.seo?.robots ?? null) },
    { path: '/testimonials', robots: metaRobots(isCmsPageIndexable(robotsPage), robotsPage.seo?.robots ?? null) },
  ];

  it('закрытая шапкой страница в карте отсутствует, открытая — присутствует', () => {
    for (const sample of samples) {
      expect(inSitemap(sample.path), `${sample.path}: robots=${String(sample.robots)}`).toBe(
        !hasNoindexRobots(sample.robots),
      );
    }
  });
});

describe('индексируемые страницы остаются в карте', () => {
  it('открытые шаблоны на месте', () => {
    for (const path of [
      '/',
      '/goroda',
      '/chat',
      '/moscow/ceny-na-benzin',
      '/arkhangelsk/ochered-na-azs',
      '/abdulino/services',
      '/moscow/chat-voditeley',
      '/moscow/ceny-na-benzin/rosneft',
      '/ceny-na-benzin/rosneft',
      '/blog/trassy/m-8',
    ]) {
      expect(inSitemap(path), path).toBe(true);
    }
  });

  it('чат выключен — закрытые чаты уходят из карты', () => {
    const closed = collectSitemapEntries(content, SITE_URL, cmsPages, { chatEnabled: false });
    const closedLoc = new Set(closed.map((item) => item.loc));
    expect(closedLoc.has(`${SITE_URL}/chat`)).toBe(false);
    expect(closedLoc.has(`${SITE_URL}/moscow/chat-voditeley`)).toBe(false);
    expect(closedLoc.has(`${SITE_URL}/moscow/chat-voditeley/ai92`)).toBe(false);
    expect(closedLoc.has(`${SITE_URL}/moscow`)).toBe(true);
  });
});
