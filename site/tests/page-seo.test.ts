import { describe, expect, it } from 'vitest';
import { makeCategory, makeCity, makeEntry, makePost } from './fixtures/cms';
import { formatRoadCode } from '../src/lib/roads';
import {
  blogCategoryPageMeta,
  blogPostPageMeta,
  cityPageMeta,
  cityServicesPageMeta,
  fuelBrandLandingMeta,
  roadFuelPageMeta,
  roadPageMeta,
  serviceCityPageMeta,
  serviceGroupPageMeta,
  serviceGroupLabel,
} from '../src/lib/page-seo';
import { servicesInCity } from '../src/lib/catalog';

const moscow = makeCity('moscow', 'Москва', 13_010_112);
const service = makeEntry('services', 'prikurit-avto', {
  name: 'Прикурить авто',
  parent_slug: 'tehpomosch',
});
const entry = makeEntry('service-city', 'moscow-prikurit-avto', {
  service: 'prikurit-avto',
  city: 'moscow',
});

describe('метатеги из полей записи и шаблонов', () => {
  it('H1 услуги берётся из h1 записи, шаблон — запасной вариант', () => {
    expect(serviceCityPageMeta({ city: moscow, entry, service })).toEqual(
      expect.objectContaining({
        title: 'Прикурить авто в городе Москва — вызов мастера 24/7',
        h1: 'Прикурить авто в городе Москва',
      }),
    );
    const withH1 = makeEntry('service-city', 'moscow-prikurit-avto', {
      service: 'prikurit-avto',
      city: 'moscow',
      h1: 'Прикурить авто в Москве',
    });
    expect(serviceCityPageMeta({ city: moscow, entry: withH1, service }).h1).toBe(
      'Прикурить авто в Москве',
    );
  });

  it('цена и время попадают в description, если они есть в CMS', () => {
    const priced = makeEntry('service-city', 'moscow-prikurit-avto', {
      service: 'prikurit-avto',
      city: 'moscow',
      price_from: 80_000,
      response_time_minutes: 30,
    });
    const meta = serviceCityPageMeta({ city: moscow, entry: priced, service });
    expect(meta.description).toContain('выезд за 30 мин');
    expect(meta.description).toContain('цена от 800');
    expect(meta.description).toContain('Оставьте заявку — исполнитель приедет.');
  });

  it('без записи service-city метатеги строятся по услуге и городу', () => {
    const meta = serviceCityPageMeta({ city: moscow, entry: null, service });
    expect(meta.title).toBe('Прикурить авто в городе Москва — вызов мастера 24/7');
    expect(meta.h1).toBe('Прикурить авто в городе Москва');
    expect(meta.description).toContain('Оставьте заявку — исполнитель приедет.');
  });

  it('лендинг бренда по городам получает собственные метатеги', () => {
    const card = makeEntry('fuel-cards', 'rosneft', { name: 'Роснефть', kind: 'station' as const });
    expect(fuelBrandLandingMeta(card)).toEqual({
      title: 'Цены на бензин Роснефть по городам — АЗС Роснефть',
      description:
        'Цены на бензин и дизель на АЗС Роснефть по городам России: где смотреть стоимость, сравнение с другими сетями и условия топливной карты.',
      h1: 'Цены на бензин Роснефть по городам',
    });
  });

  it('SEO города берётся из записи города', () => {
    const city = {
      ...moscow,
      seo: {
        title: 'Помощь водителям в Москве',
        description: 'Техпомощь и топливо в Москве',
        canonical: 'https://za-rulem.org/moscow',
        robots: 'index,follow',
        og_title: null,
        og_description: null,
        og_image: null,
      },
    };
    expect(cityPageMeta(city)).toEqual({
      title: 'Помощь водителям в Москве',
      description: 'Техпомощь и топливо в Москве',
      h1: 'Помощь на дороге в городе Москва',
    });
  });

  it('хабы города и группы получают свои шаблоны', () => {
    expect(cityServicesPageMeta(moscow).h1).toBe('Услуги в городе Москва');
    expect(serviceGroupLabel('toplivo')).toBe('Доставка топлива');
    expect(serviceGroupPageMeta('toplivo', moscow, []).title).toBe(
      'Доставка топлива в городе Москва — заказ онлайн',
    );
    const links = servicesInCity([entry], [service], 'moscow', 'tehpomosch');
    expect(serviceGroupPageMeta('tehpomosch', moscow, links).h1).toBe(
      'Техпомощь на дороге в городе Москва',
    );
  });

  it('трасса: код из slug и SEO первой страницы', () => {
    const road = makeEntry('roads', 'm-4', {
      code: 'm-4',
      name: 'М-4 «Дон»',
      route_seo_title: 'Помощь на дороге М-4',
    });
    expect(formatRoadCode('m-4')).toBe('М-4');
    expect(formatRoadCode('a-113')).toBe('А-113');
    expect(roadPageMeta(road)).toEqual({
      title: 'Помощь на дороге М-4',
      description: 'Техпомощь и доставка топлива на трассе М-4 «Дон»: время подачи, условия и заявка онлайн.',
      h1: 'Помощь на дороге М-4 «Дон»',
    });
  });
});

describe('метатеги статьи', () => {
  it('SEO записи важнее шаблона', () => {
    const seo = {
      title: 'Свой title',
      description: 'Своё описание',
      canonical: null,
      robots: null,
      og_title: null,
      og_description: null,
      og_image: null,
    };
    const post = makePost('kak', 'Как прикурить', { seo, categories: [20] });
    expect(blogPostPageMeta(post)).toEqual({
      title: 'Свой title',
      description: 'Своё описание',
      h1: 'Как прикурить',
    });
    expect(blogPostPageMeta(makePost('kak', 'Как прикурить')).title).toBe('Как прикурить — За рулём');
  });
});

describe('метатеги рубрики блога', () => {
  it('берёт title и description из модели страницы рубрики', () => {
    const category = makeCategory(22, 'akb', 'Аккумулятор и мороз');
    const seo = {
      title: 'Аккумулятор и мороз: статьи',
      description: 'Как запустить машину в мороз и не убить аккумулятор.',
      canonical: null,
      robots: null,
      og_title: null,
      og_description: null,
      og_image: null,
    };
    expect(blogCategoryPageMeta({ ...category, seo })).toEqual({
      title: 'Аккумулятор и мороз: статьи',
      description: 'Как запустить машину в мороз и не убить аккумулятор.',
      h1: 'Аккумулятор и мороз',
    });
  });

  it('без SEO рубрики строит шаблон с её названием', () => {
    const meta = blogCategoryPageMeta(makeCategory(20, 'toplivo', 'Топливо'));
    expect(meta.h1).toBe('Топливо');
    expect(meta.title).toContain('Топливо');
    expect(meta.description).toContain('Топливо');
  });
});

describe('две страницы трассы: помощь на дороге и наличие топлива', () => {
  const road = makeEntry('roads', 'm-4', {
    code: 'm-4',
    name: 'М-4 «Дон»',
    route_seo_title: 'Помощь на дороге М-4 «Дон»: выезд 24/7',
    route_seo_description: 'Техпомощь и доставка топлива на М-4 «Дон»: Венёв, Богородицк, Ефремов, Краснодар.',
    route_seo_h1: 'Помощь на дороге М-4 «Дон»',
    fuel_seo_title: 'Бензин на трассе М-4 «Дон»: АЗС и цены',
    fuel_seo_description: 'Наличие бензина и дизеля на М-4 «Дон»: АЗС по километрам, очереди в сезон.',
    fuel_seo_h1: 'Бензин на трассе М-4 «Дон»',
  });

  it('title, H1 и description расходятся по полям route_* и fuel_*', () => {
    const commercial = roadPageMeta(road);
    const fuel = roadFuelPageMeta(road, null);
    expect(commercial).toEqual({
      title: 'Помощь на дороге М-4 «Дон»: выезд 24/7',
      description: 'Техпомощь и доставка топлива на М-4 «Дон»: Венёв, Богородицк, Ефремов, Краснодар.',
      h1: 'Помощь на дороге М-4 «Дон»',
    });
    expect(fuel).toEqual({
      title: 'Бензин на трассе М-4 «Дон»: АЗС и цены',
      description: 'Наличие бензина и дизеля на М-4 «Дон»: АЗС по километрам, очереди в сезон.',
      h1: 'Бензин на трассе М-4 «Дон»',
    });
    expect(fuel.title).not.toBe(commercial.title);
    expect(fuel.h1).not.toBe(commercial.h1);
    expect(fuel.description).not.toBe(commercial.description);
  });

  it('без полей CMS шаблоны тоже расходятся по интенту', () => {
    const bare = makeEntry('roads', 'm-4', { code: 'm-4', name: 'М-4 «Дон»' });
    const commercial = roadPageMeta(bare);
    const fuel = roadFuelPageMeta(bare, null);
    expect(commercial).toEqual({
      title: 'Помощь на дороге М-4: выезд 24/7',
      description: 'Техпомощь и доставка топлива на трассе М-4 «Дон»: время подачи, условия и заявка онлайн.',
      h1: 'Помощь на дороге М-4 «Дон»',
    });
    expect(fuel).toEqual({
      title: 'Бензин на трассе М-4: заправки и цены',
      description: 'Наличие бензина и дизеля на трассе М-4 «Дон»: АЗС, цены и где заправиться.',
      h1: 'Бензин на трассе М-4 «Дон»',
    });
    expect(fuel.h1).not.toBe(commercial.h1);
  });

  it('статья рубрики trassy задаёт информационной странице свой title и description', () => {
    const post = makePost('m-4', 'Бензин на трассе М-4 «Дон»: где заправиться', {
      seo: {
        title: 'Бензин на трассе М-4 «Дон»: где заправиться',
        description: 'Где искать АЗС на М-4 «Дон» и что делать, если топливо кончилось на трассе.',
        canonical: 'https://za-rulem.org/blog/trassy/m-4',
        robots: 'index,follow',
        og_title: null,
        og_description: null,
        og_image: null,
      },
      categories: [23],
    });
    const fuel = roadFuelPageMeta(road, post);
    const commercial = roadPageMeta(road);
    expect(fuel.title).toBe('Бензин на трассе М-4 «Дон»: где заправиться');
    expect(fuel.h1).toBe('Бензин на трассе М-4 «Дон»');
    expect(fuel.h1).toBe(roadFuelPageMeta(road, null).h1);
    expect(fuel.h1).not.toBe(commercial.h1);
    expect(fuel.description).not.toBe(commercial.description);
  });
});
