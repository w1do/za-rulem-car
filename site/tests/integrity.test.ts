import { describe, expect, it } from 'vitest';
import {
  collectBarePaths,
  collectBrokenLinks,
  collectTrassyRoadCollisions,
  formatBarePaths,
  formatBrokenLinks,
} from '../src/lib/integrity';
import type { IntegrityData } from '../src/lib/integrity';
import { makeCategory, makeEntry, makePost, validIntegrityData } from './fixtures/cms';

describe('проверка целостности text-slug связей', () => {
  it('на пустых данных не находит битых связей', () => {
    const empty: IntegrityData = {
      services: [],
      serviceCity: [],
      fuelCards: [],
      roads: [],
      partners: [],
      faq: [],
      cases: [],
      reviews: [],
      homeSections: [],
      cities: [],
      posts: [],
    };

    expect(collectBrokenLinks(empty)).toEqual([]);
  });

  it('на корректном наборе связей ничего не возвращает', () => {
    expect(collectBrokenLinks(validIntegrityData())).toEqual([]);
  });

  it('находит битые ссылки во всех видах связей', () => {
    const data = validIntegrityData();
    const brokenData: IntegrityData = {
      ...data,
      services: [
        makeEntry('services', 'prikurit-avto', {
          parent_slug: 'tehpomosch',
          faq_refs: 'faq-1,nope',
          related_articles: 'missing-post',
        }),
      ],
      serviceCity: [
        makeEntry('service-city', 'moscow-prikurit-avto', {
          service: 'nope',
          city: 'saint_petersburg',
          related_cities: 'kazan',
        }),
      ],
      fuelCards: [makeEntry('fuel-cards', 'rosneft', { partner: 'nope' })],
      roads: [makeEntry('roads', 'm-8', { regions: 'kazan', azs_list: 'nope' })],
      partners: [makeEntry('partners', 'partner-1', { cities: 'kazan', services: 'nope' })],
      faq: [makeEntry('faq', 'faq-1', { question: 'Вопрос', cities: 'kazan', services: 'nope' })],
      cases: [makeEntry('cases', 'case-1', { city: 'kazan', service: 'nope', review: 'nope' })],
      reviews: [makeEntry('reviews', 'review-1', { city: 'kazan', service: 'nope' })],
      homeSections: [makeEntry('home-sections', 'services', { kind: 'services', items: 'nope' })],
    };

    const broken = collectBrokenLinks(brokenData);
    const keys = broken.map((item) => `${item.source}.${item.field}:${item.target}`);

    expect(keys).toEqual(
      expect.arrayContaining([
        'services/prikurit-avto.faq_refs:nope',
        'services/prikurit-avto.related_articles:missing-post',
        'service-city/moscow-prikurit-avto.service:nope',
        'service-city/moscow-prikurit-avto.city:saint_petersburg',
        'service-city/moscow-prikurit-avto.related_cities:kazan',
        'fuel-cards/rosneft.partner:nope',
        'roads/m-8.regions:kazan',
        'roads/m-8.azs_list:nope',
        'partners/partner-1.cities:kazan',
        'partners/partner-1.services:nope',
        'faq/faq-1.services:nope',
        'cases/case-1.review:nope',
        'reviews/review-1.service:nope',
        'home-sections/services.items:nope',
      ]),
    );
  });

  it('помечает CMS-slug с подчёркиванием отдельной причиной', () => {
    const data = validIntegrityData();
    const broken = collectBrokenLinks({
      ...data,
      serviceCity: [makeEntry('service-city', 'x', { city: 'saint_petersburg' })],
    });

    const item = broken.find((link) => link.field === 'city');
    expect(item?.reason).toContain('подчёркиванием');
  });

  it('проверяет ветку услуги parent_slug', () => {
    const data = validIntegrityData();
    const broken = collectBrokenLinks({
      ...data,
      services: [makeEntry('services', 'x', { parent_slug: 'chto-to' })],
    });

    expect(broken[0]?.field).toBe('parent_slug');
    expect(formatBrokenLinks(broken)).toContain('tehpomosch, toplivo');
  });
});

describe('голые внутренние пути в текстах CMS', () => {
  const data = validIntegrityData();

  it('ловит путь в ответе на вопрос и в тексте страницы', () => {
    const bare = collectBarePaths({
      ...data,
      faq: [makeEntry('faq', 'skolko-zhdat', { question: 'Сколько ждать?', answer: 'Услуги — /moscow/services/tehpomosch, помощь на трассах — /route.' })],
      pages: [
        {
          id: 1,
          title: 'О сервисе',
          slug: 'about',
          body: 'Смотрите [цены](/ceny-na-benzin) и /blog.',
          locale: 'ru',
          status: 'published',
          published_at: '2026-12-08T09:00:00+00:00',
          is_index: true,
          path: null,
          url: null,
          seo: null,
        },
      ],
    });

    expect(bare).toEqual([
      { source: 'faq/skolko-zhdat', field: 'answer', target: '/moscow/services/tehpomosch' },
      { source: 'faq/skolko-zhdat', field: 'answer', target: '/route' },
      { source: 'pages/about', field: 'body', target: '/blog' },
    ]);
  });

  it('ищет пути в теле и блоках поста, не трогая markdown-ссылки', () => {
    const bare = collectBarePaths({
      ...data,
      posts: [
        makePost('m-4', 'М-4', {
          body: 'Заправиться можно на /route/m-4 и [на М-4](/blog/trassy/m-4).',
          blocks: [{ id: 'b1', title: 'Раздел', markdown: 'Цены — /ceny-na-benzin/ai95.' }],
        }),
      ],
    });

    expect(bare.map((item) => item.target)).toEqual(['/route/m-4', '/ceny-na-benzin/ai95']);
    expect(bare.map((item) => item.field)).toEqual(['body', 'blocks/b1']);
  });

  it('внешние адреса и код в тексте не считаются путями', () => {
    const bare = collectBarePaths({
      ...data,
      posts: [
        makePost('x', 'X', {
          body: 'Смотрите https://za-rulem.org/blog и `curl /moscow/services` и /blog/x.',
        }),
      ],
    });

    expect(bare.map((item) => item.target)).toEqual(['/blog/x']);
    expect(formatBarePaths(bare)).toContain('posts/x.body → /blog/x');
  });

  it('на корректных данных замечаний нет', () => {
    expect(collectBarePaths(data)).toEqual([]);
  });
});

describe('коллизия слагов поста рубрики trassy и трассы', () => {
  const categories = [makeCategory(23, 'trassy', 'Трассы')];

  it('совпадение слага поста и трассы — ошибка', () => {
    const collisions = collectTrassyRoadCollisions(
      [makePost('m-4', 'Бензин на М-4', { categories: [23] })],
      [makeEntry('roads', 'm-4', { code: 'm-4' })],
      categories,
    );

    expect(collisions).toHaveLength(1);
    expect(collisions[0]?.reason).toContain('/blog/trassy/{road}');
  });

  it('пост другой рубрики с тем же слагом — не коллизия', () => {
    const collisions = collectTrassyRoadCollisions(
      [makePost('m-4', 'Бензин на М-4', { categories: [20] })],
      [makeEntry('roads', 'm-4', { code: 'm-4' })],
      categories,
    );

    expect(collisions).toEqual([]);
  });
});
