import { describe, expect, it } from 'vitest';
import type { FuelCardEntry } from '../src/lib/cms/collections';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import { fuelBrandFaq, isFuelBrandCityIndexable, isFuelBrandHubIndexable } from '../src/lib/fuel';
import { collectSitemapEntries } from '../src/lib/sitemap';
import { makeCity, makeEntry } from './fixtures/cms';

const SITE_URL = 'https://za-rulem.org';

const cards: readonly FuelCardEntry[] = [
  makeEntry('fuel-cards', 'rosneft', {
    name: 'Роснефть',
    kind: 'station',
    price_page_enabled: true,
    description: 'Сеть АЗС Роснефть',
  }),
  makeEntry('fuel-cards', 'lukoil', {
    name: 'Лукойл',
    kind: 'station',
    price_page_enabled: false,
    description: 'Сеть АЗС Лукойл',
  }),
  makeEntry('fuel-cards', 'irbis', { name: 'Ирбис', kind: 'card', description: 'Топливная карта Ирбис' }),
  makeEntry('fuel-cards', 'signal', { name: 'Сигнал', kind: 'card', price_page_enabled: false, description: 'Карта Сигнал' }),
  makeEntry('fuel-cards', 'tpk', { name: 'ТПК', kind: 'station', price_page_enabled: true }),
  makeEntry('fuel-cards', 'kondor', {
    name: 'Кондор',
    kind: 'station',
    price_page_enabled: true,
    description: 'Сеть АЗС Кондор',
    seo_noindex: true,
  }),
];

function content(): SiteContent {
  return {
    ...emptySiteContent(),
    fuelCards: cards,
    cities: [makeCity('moscow', 'Москва', 13_010_112)],
  };
}

describe('индексируемость бренда в городе', () => {
  it('сеть АЗС с открытой страницей цен и текстом индексируется', () => {
    expect(isFuelBrandCityIndexable(cards[0]!)).toBe(true);
  });

  it('выключенная страница цен оставляет городскую страницу в noindex', () => {
    expect(isFuelBrandCityIndexable(cards[1]!)).toBe(false);
  });

  it('топливная карта не сеть АЗС: городская страница в noindex', () => {
    expect(isFuelBrandCityIndexable(cards[2]!)).toBe(false);
    expect(isFuelBrandCityIndexable(cards[3]!)).toBe(false);
  });

  it('карточка без текста и закрытая вручную не индексируются', () => {
    expect(isFuelBrandCityIndexable(cards[4]!)).toBe(false);
    expect(isFuelBrandCityIndexable(cards[5]!)).toBe(false);
  });
});

describe('индексируемость бренд-хаба /ceny-na-benzin/{brand}', () => {
  it('хаб индексируется у любого бренда с текстом, включая карты', () => {
    expect(isFuelBrandHubIndexable(cards[0]!)).toBe(true);
    expect(isFuelBrandHubIndexable(cards[1]!)).toBe(true);
    expect(isFuelBrandHubIndexable(cards[3]!)).toBe(true);
  });

  it('без текста и с seo_noindex хаб остаётся в noindex', () => {
    expect(isFuelBrandHubIndexable(cards[4]!)).toBe(false);
    expect(isFuelBrandHubIndexable(cards[5]!)).toBe(false);
  });
});

describe('FAQ страниц бренда', () => {
  it('в городе — три вопроса про заправку, цену и оплату', () => {
    const items = fuelBrandFaq({ brandName: 'Роснефть', isStation: true, cityName: 'Москва' });
    expect(items).toHaveLength(3);
    expect(items[0]?.question).toBe('Где заправиться Роснефть в городе Москва?');
    expect(items[1]?.answer).toContain('в городе Москва');
  });

  it('по городам — три вопроса про цены, карту и разницу по регионам', () => {
    const items = fuelBrandFaq({ brandName: 'Ирбис', isStation: false, cityName: null });
    expect(items).toHaveLength(3);
    expect(items[0]?.question).toBe('Где смотреть цены Ирбис по городам?');
    expect(items[1]?.answer).toContain('это топливная карта');
  });

  it('ответы не обещают сводных цен по сети', () => {
    const items = fuelBrandFaq({ brandName: 'Лукойл', isStation: true, cityName: null });
    expect(items[0]?.answer).toContain('Сводных цен по всей сети');
    expect(items.some((item) => item.answer.includes('очередь'))).toBe(false);
  });
});

describe('sitemap: бренды', () => {
  const locations = collectSitemapEntries(content(), SITE_URL).map((item) => item.loc);

  it('городская страница бренда в карте только у индексируемой сети', () => {
    expect(locations).toContain(`${SITE_URL}/moscow/ceny-na-benzin/rosneft`);
    expect(locations).not.toContain(`${SITE_URL}/moscow/ceny-na-benzin/lukoil`);
    expect(locations).not.toContain(`${SITE_URL}/moscow/ceny-na-benzin/irbis`);
  });

  it('хаб бренда в карте, если страница индексируется', () => {
    expect(locations).toContain(`${SITE_URL}/ceny-na-benzin/lukoil`);
    expect(locations).toContain(`${SITE_URL}/ceny-na-benzin/signal`);
    expect(locations).not.toContain(`${SITE_URL}/ceny-na-benzin/tpk`);
    expect(locations).not.toContain(`${SITE_URL}/ceny-na-benzin/kondor`);
  });

  it('карточка топливной карты с seo_noindex уходит из карты: страница в noindex', () => {
    expect(locations).toContain(`${SITE_URL}/toplivnye-karty/irbis`);
    expect(locations).not.toContain(`${SITE_URL}/toplivnye-karty/kondor`);
  });
});

describe('sitemap: городские страницы цен с canonical на глобальную карту', () => {
  const glued: readonly FuelCardEntry[] = [
    makeEntry('fuel-cards', 'rosneft', {
      name: 'Роснефть',
      kind: 'station',
      price_page_enabled: true,
      description: 'Сеть АЗС Роснефть',
      seo_canonical: 'https://za-rulem.org/toplivnye-karty/rosneft',
    }),
  ];
  const locations = collectSitemapEntries(
    {
      ...emptySiteContent(),
      fuelCards: glued,
      cities: [makeCity('moscow', 'Москва', 13_010_112)],
    },
    SITE_URL,
  ).map((item) => item.loc);

  it('городская страница с чужим canonical в карту не входит', () => {
    expect(locations).not.toContain(`${SITE_URL}/moscow/ceny-na-benzin/rosneft`);
  });

  it('глобальная карточка и бренд-хаб остаются в карте', () => {
    expect(locations).toContain(`${SITE_URL}/toplivnye-karty/rosneft`);
    expect(locations).toContain(`${SITE_URL}/ceny-na-benzin/rosneft`);
  });
});
