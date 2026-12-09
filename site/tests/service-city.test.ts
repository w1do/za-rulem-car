import { describe, expect, it } from 'vitest';
import {
  isServiceCityIndexable,
  otherServicePages,
  resolveServiceFaq,
  resolveServicePage,
  serviceCanonicalPath,
  serviceCatalog,
  serviceNeighbourCities,
} from '../src/lib/catalog';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import { canonicalPath } from '../src/lib/seo';
import { collectSitemapEntries } from '../src/lib/sitemap';
import { makeCity, makeEntry } from './fixtures/cms';

const SITE_URL = 'https://za-rulem.org';

const cities = [
  makeCity('moscow', 'Москва', 13_010_112),
  makeCity('saint_petersburg', 'Санкт-Петербург', 5_601_911),
  makeCity('kazan', 'Казань', 1_308_660),
];

const services = [
  makeEntry('services', 'prikurit-avto', {
    name: 'Прикурить авто',
    parent_slug: 'tehpomosch',
    description: 'Приедем и прикурим',
    body: '## Что входит\n\nЗапуск от пускового устройства.',
    faq_refs: 'kak-prikurit-avto',
  }),
  makeEntry('services', 'podvoz-benzina', {
    name: 'Подвоз бензина',
    parent_slug: 'toplivo',
    description: 'Привезём бензин к машине',
  }),
  makeEntry('services', 'podvoz-topliva', {
    name: 'Подвоз топлива',
    parent_slug: 'tehpomosch',
    description: 'Привезём топливо к машине',
  }),
  makeEntry('services', 'toplivo', { name: 'Топливо' }),
];

const faq = [
  makeEntry('faq', 'kak-prikurit-avto', {
    question: 'Как прикурить авто?',
    answer_short: 'Мастер приедет с пусковым устройством.',
    services: 'prikurit-avto',
  }),
  makeEntry('faq', 'skolko-zhdat-tehpomosch', {
    question: 'Сколько ждать техпомощь?',
    answer_short: 'Обычно 20–40 минут.',
    services: 'tehpomosch',
  }),
  makeEntry('faq', 'mozhno-li-zakazat-benzin', {
    question: 'Можно заказать бензин?',
    answer_short: 'Да, от 20 литров.',
    services: 'podvoz-benzina',
  }),
];

describe('справочник услуг для страниц «услуга × город»', () => {
  it('в страницы попадают услуги с веткой, хаб без ветки — нет', () => {
    expect(serviceCatalog(services).map((item) => item.service.slug)).toEqual([
      'prikurit-avto',
      'podvoz-benzina',
      'podvoz-topliva',
    ]);
  });

  it('«другие услуги» не повторяют текущую', () => {
    expect(otherServicePages(services, 'prikurit-avto').map((item) => item.service.slug)).toEqual([
      'podvoz-benzina',
      'podvoz-topliva',
    ]);
  });
});

describe('индексируемость пары «услуга × город»', () => {
  it('без городской записи индексируется только адрес из реестра старых URL', () => {
    // `/abakan/services/tehpomosch/prikurit-avto` — старый адрес, он в индексе.
    expect(isServiceCityIndexable('abakan', services[0]!, null)).toBe(true);
    // Пары `/moscow/...` на старом сайте не было: комбинация остаётся в noindex.
    expect(isServiceCityIndexable('moscow', services[0]!, null)).toBe(false);
  });

  it('с записью service-city индексируется пара из любого города', () => {
    const open = makeEntry('service-city', 'moscow-prikurit-avto', {
      service: 'prikurit-avto',
      city: 'moscow',
    });
    expect(isServiceCityIndexable('moscow', services[0]!, open)).toBe(true);
  });

  it('noindex остаётся у записи с seo_noindex', () => {
    const closed = makeEntry('service-city', 'moscow-prikurit-avto', {
      service: 'prikurit-avto',
      city: 'moscow',
      seo_noindex: true,
    });
    expect(isServiceCityIndexable('moscow', services[0]!, closed)).toBe(false);
  });

  it('карточка без текста и городская запись без текста — не индексируются', () => {
    const empty = makeEntry('services', 'bez-teksta', { name: 'Без текста', parent_slug: 'tehpomosch' });
    expect(isServiceCityIndexable('moscow', empty, null)).toBe(false);
    const emptyEntry = makeEntry('service-city', 'moscow-bez-teksta', {
      service: 'bez-teksta',
      city: 'moscow',
    });
    expect(isServiceCityIndexable('moscow', empty, emptyEntry)).toBe(false);
    const withCityText = makeEntry('service-city', 'moscow-bez-teksta', {
      service: 'bez-teksta',
      city: 'moscow',
      intro: 'Текст по городу',
    });
    expect(isServiceCityIndexable('moscow', empty, withCityText)).toBe(true);
  });
});

describe('несуществующие пары — 404, а не noindex', () => {
  it('неизвестная услуга и чужая ветка дают null', () => {
    expect(resolveServicePage(services, [], 'moscow', 'tehpomosch', 'net-takoy')).toBeNull();
    expect(resolveServicePage(services, [], 'moscow', 'toplivo', 'prikurit-avto')).toBeNull();
  });

  it('известная пара резолвится и без городской записи', () => {
    expect(resolveServicePage(services, [], 'kazan', 'toplivo', 'podvoz-benzina')).toMatchObject({
      service: { slug: 'podvoz-benzina' },
      entry: null,
    });
  });
});

describe('FAQ страницы услуги', () => {
  it('берёт связи карточки, затем вопросы, привязанные к услуге', () => {
    expect(resolveServiceFaq(faq, services[0]!, null).map((item) => item.slug)).toEqual([
      'kak-prikurit-avto',
    ]);
    expect(resolveServiceFaq(faq, services[1]!, null).map((item) => item.slug)).toEqual([
      'mozhno-li-zakazat-benzin',
    ]);
  });

  it('добирает вопросы городской записи и не превышает лимит', () => {
    const cityEntry = makeEntry('service-city', 'moscow-podvoz-benzina', {
      service: 'podvoz-benzina',
      city: 'moscow',
      faq: 'skolko-zhdat-tehpomosch',
    });
    expect(resolveServiceFaq(faq, services[1]!, cityEntry).map((item) => item.slug)).toEqual([
      'skolko-zhdat-tehpomosch',
      'mozhno-li-zakazat-benzin',
    ]);
    expect(resolveServiceFaq(faq, services[0]!, cityEntry, 1)).toHaveLength(1);
  });
});

describe('блок «услуга в других городах»', () => {
  const entries = [
    makeEntry('service-city', 'moscow-prikurit-avto', {
      service: 'prikurit-avto',
      city: 'moscow',
      related_cities: 'kazan',
    }),
    makeEntry('service-city', 'saint-petersburg-prikurit-avto', {
      service: 'prikurit-avto',
      city: 'saint-petersburg',
    }),
  ];

  it('сначала соседние города из записи, затем города с записью услуги', () => {
    expect(serviceNeighbourCities(cities, entries, 'prikurit-avto', 'moscow', entries[0]!)).toEqual([
      'kazan',
      'saint-petersburg',
    ]);
  });

  it('без данных добирает крупные города и не повторяет текущий', () => {
    expect(serviceNeighbourCities(cities, [], 'podvoz-benzina', 'moscow', null, 2)).toEqual([
      'saint-petersburg',
      'kazan',
    ]);
    expect(serviceNeighbourCities(cities, entries, 'prikurit-avto', 'moscow', null)).not.toContain('moscow');
  });
});

/** Города с адресами в реестре старых URL: `/abakan/services/tehpomosch/prikurit-avto`. */
const registryCities = [makeCity('abakan', 'Абакан', 1000), makeCity('arkhangelsk', 'Архангельск', 1000)];

function content(
  serviceCity: SiteContent['serviceCity'] = [],
  cityList: typeof cities = cities,
): SiteContent {
  return { ...emptySiteContent(), services, serviceCity, cities: cityList };
}

describe('sitemap: пары «услуга × город»', () => {
  it('без городских записей в карту идут только пары из реестра старых URL', () => {
    const locations = collectSitemapEntries(content([], registryCities), SITE_URL).map((item) => item.loc);
    expect(locations).toContain(`${SITE_URL}/abakan/services/tehpomosch/prikurit-avto`);
    expect(locations).toContain(`${SITE_URL}/arkhangelsk/services/toplivo/podvoz-benzina`);
    // Сгенерированных комбинаций в реестре нет: страница отдаётся, но в noindex.
    expect(locations).not.toContain(`${SITE_URL}/kazan/services/toplivo/podvoz-benzina`);
    expect(locations).not.toContain(`${SITE_URL}/moscow/services/toplivo/podvoz-benzina`);
  });

  it('дубль с canonical на другую услугу в карту не попадает', () => {
    const locations = collectSitemapEntries(content(), SITE_URL).map((item) => item.loc);
    expect(locations).not.toContain(`${SITE_URL}/moscow/services/tehpomosch/podvoz-topliva`);
  });

  it('пара с seo_noindex закрыта в карте', () => {
    const closed = [
      makeEntry('service-city', 'kazan-podvoz-benzina', {
        service: 'podvoz-benzina',
        city: 'kazan',
        seo_noindex: true,
      }),
    ];
    const locations = collectSitemapEntries(content(closed), SITE_URL).map((item) => item.loc);
    expect(locations).not.toContain(`${SITE_URL}/kazan/services/toplivo/podvoz-benzina`);
    // Хаб ветки в реестре индексируется независимо от пар внутри.
    expect(locations).toContain(`${SITE_URL}/kazan/services/toplivo`);
  });

  it('запись CMS открывает пару, которой не было на старом сайте', () => {
    const open = [
      makeEntry('service-city', 'kazan-podvoz-benzina', {
        service: 'podvoz-benzina',
        city: 'kazan',
      }),
    ];
    const locations = collectSitemapEntries(content(open), SITE_URL).map((item) => item.loc);
    expect(locations).toContain(`${SITE_URL}/kazan/services/toplivo/podvoz-benzina`);
  });
});

describe('canonical страницы услуги в городе', () => {
  it('у обычной пары canonical — собственный адрес', () => {
    const path = serviceCanonicalPath('moscow', 'tehpomosch', 'prikurit-avto');
    expect(path).toBe('/moscow/services/tehpomosch/prikurit-avto');
    expect(canonicalPath(path, null)).toBe(path);
  });

  it('у дубля canonical ведёт на основную услугу', () => {
    const path = serviceCanonicalPath('moscow', 'tehpomosch', 'podvoz-topliva');
    expect(path).toBe('/moscow/services/toplivo/podvoz-benzina');
    expect(canonicalPath(path, null)).toBe(path);
  });

  it('canonical остаётся адресом шаблона и при совпавшем значении CMS', () => {
    const own = 'https://za-rulem.org/kazan/services/toplivo/podvoz-benzina';
    expect(canonicalPath('/kazan/services/toplivo/podvoz-benzina', own)).toBe(
      '/kazan/services/toplivo/podvoz-benzina',
    );
  });
});
