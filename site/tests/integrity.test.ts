import { describe, expect, it } from 'vitest';
import { collectBrokenLinks, formatBrokenLinks } from '../src/lib/integrity';
import type { IntegrityData } from '../src/lib/integrity';
import { makeEntry, validIntegrityData } from './fixtures/cms';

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
