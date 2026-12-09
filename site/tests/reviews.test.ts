import { describe, expect, it } from 'vitest';
import type { ReviewEntry } from '../src/lib/cms/collections';
import { cityReviewItems } from '../src/lib/reviews';
import { makeEntry } from './fixtures/cms';

const services = [
  makeEntry('services', 'prikurit-avto', { name: 'Прикурить авто', parent_slug: 'tehpomosch' }),
];

const reviews = [
  makeEntry('reviews', 'moskva-prikurit', {
    author: 'Иван',
    city: 'moscow',
    service: 'prikurit-avto',
    rating: 5,
    text: 'Приехали за 25 минут, запустили.',
    date: '2026-12-01T09:00:00+00:00',
    source: 'yandex',
  }),
  makeEntry('reviews', 'kazan-bez-teksta', { author: 'Пётр', city: 'moscow' }),
  makeEntry('reviews', 'spb-prikurit', {
    author: 'Ольга',
    city: 'saint-petersburg',
    service: 'prikurit-avto',
    text: 'Помогли на трассе.',
    source: 'site',
  }),
];

describe('отзывы города', () => {
  it('берёт отзывы своего города и сводит поля для блока', () => {
    const items = cityReviewItems(reviews, services, 'moscow');
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      author: 'Иван',
      rating: 5,
      service: 'Прикурить авто',
      date: '1 декабря 2026 г.',
      source: 'Яндекс Карты',
    });
  });

  it('отзыв без текста в блок не попадает', () => {
    expect(cityReviewItems(reviews, services, 'moscow').map((item) => item.author)).not.toContain('Пётр');
  });

  it('чужой город и лимит соблюдаются', () => {
    expect(cityReviewItems(reviews, services, 'kazan')).toEqual([]);
    expect(cityReviewItems(reviews, services, 'saint-petersburg', 1)).toHaveLength(1);
  });

  it('неизвестный источник остаётся как есть, без подписи', () => {
    const custom: readonly ReviewEntry[] = [
      makeEntry('reviews', 'omsk', { author: 'Анна', city: 'omsk', text: 'Спасибо', source: 'site' }),
    ];
    expect(cityReviewItems(custom, services, 'omsk')[0]?.source).toBe('Отзыв с сайта');
  });
});
