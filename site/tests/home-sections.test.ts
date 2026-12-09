import { describe, expect, it } from 'vitest';
import { makeCity, makeEntry, makePost } from './fixtures/cms';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import type { HomeSectionEntry, HomeSectionKind } from '../src/lib/cms/collections';
import {
  homeFaqItems,
  homeNumbers,
  homeSectionPlan,
  markdownBullets,
  markdownSteps,
  orderBySlugs,
  servicesWithGroup,
} from '../src/lib/home';

function section(
  slug: string,
  kind: HomeSectionKind | null,
  sort: number,
  extra: Partial<HomeSectionEntry['values']> = {},
): HomeSectionEntry {
  const values: HomeSectionEntry['values'] = { kind, sort, is_published: true, ...extra };
  return makeEntry('home-sections', slug, values, slug);
}

function content(overrides: Partial<SiteContent> = {}): SiteContent {
  return { ...emptySiteContent(), ...overrides };
}

/** Опубликованный контент всех коллекций, которые заполняют секции главной. */
function fullContent(): SiteContent {
  return content({
    services: [
      makeEntry('services', 'tehpomosch', { name: 'Техпомощь', sort: 10 }),
      makeEntry('services', 'prikurit-avto', { name: 'Прикурить', parent_slug: 'tehpomosch', sort: 11 }),
      makeEntry('services', 'podvoz-benzina', { name: 'Бензин', parent_slug: 'toplivo', sort: 12 }),
    ],
    serviceCity: [makeEntry('service-city', 'moscow-prikurit-avto', { service: 'prikurit-avto', city: 'moscow' })],
    cities: [makeCity('moscow', 'Москва', 13_010_112), makeCity('kazan', 'Казань', 1_308_660)],
    fuelCards: [makeEntry('fuel-cards', 'lukoil', { name: 'Лукойл' })],
    roads: [makeEntry('roads', 'm-8', { code: 'm-8' })],
    partners: [makeEntry('partners', 'evakuaciya', { name: 'Эвакуация', discount: '−15 %' })],
    cases: [makeEntry('cases', 'case-1', { city: 'moscow', problem: 'Встал на обочине' })],
    reviews: [makeEntry('reviews', 'review-1', { author: 'Иван', rating: 5, text: 'Помогли' })],
    faq: [makeEntry('faq', 'faq-1', { question: 'Сколько ждать?', answer_short: 'Около 40 минут' })],
    posts: [makePost('kak-prikurit-avto', 'Как прикурить авто')],
  });
}

const ALL_SECTIONS: readonly HomeSectionEntry[] = [
  section('hero', 'hero', 10),
  section('services', 'services', 20),
  section('map', 'map', 25),
  section('cities', 'cities', 30),
  section('road-help', 'road_help', 40, { body: 'Сообщите километр и направление.' }),
  section('how-it-works', 'how_it_works', 50, { body: '1. Выберите услугу.' }),
  section('why-us', 'why_us', 60, { body: '- **Цена до выезда.** Называют заранее.' }),
  section('numbers', 'numbers', 70),
  section('safety', 'safety', 80, { body: '- Включите аварийку.' }),
  section('partners', 'partners', 90),
  section('cases', 'cases', 100),
  section('reviews', 'reviews', 110),
  section('blog', 'blog', 120),
  section('faq', 'faq', 130),
  section('cta', 'cta', 140),
  section('footer-cta', 'footer_cta', 150),
];

describe('план секций главной', () => {
  it('рендерит все секции в порядке sort из CMS', () => {
    const plan = homeSectionPlan(content({ ...fullContent(), homeSections: ALL_SECTIONS }));
    expect(plan.map((item) => item.kind)).toEqual([
      'hero',
      'services',
      'map',
      'cities',
      'road_help',
      'how_it_works',
      'why_us',
      'numbers',
      'safety',
      'partners',
      'cases',
      'reviews',
      'blog',
      'faq',
      'cta',
      'footer_cta',
    ]);
  });

  it('порядок не зависит от порядка записей в ответе CMS', () => {
    const shuffled = [...ALL_SECTIONS].reverse();
    const plan = homeSectionPlan(content({ ...fullContent(), homeSections: shuffled }));
    expect(plan.map((item) => item.section.slug)).toEqual(ALL_SECTIONS.map((entry) => entry.slug));
  });

  it('без данных коллекций остаются только раскладка и текстовые секции', () => {
    const plan = homeSectionPlan(content({ homeSections: ALL_SECTIONS }));
    expect(plan.map((item) => item.kind)).toEqual([
      'hero',
      'road_help',
      'how_it_works',
      'why_us',
      'safety',
      'cta',
      'footer_cta',
    ]);
  });

  it('пустая коллекция убирает свою секцию, остальные остаются', () => {
    const plan = homeSectionPlan(content({ ...fullContent(), homeSections: ALL_SECTIONS, reviews: [] }));
    expect(plan.map((item) => item.kind)).not.toContain('reviews');
    expect(plan.map((item) => item.kind)).toContain('partners');
  });

  it('секция без тела и подзаголовка не рендерится даже при наличии записи', () => {
    const plan = homeSectionPlan(
      content({ homeSections: [section('safety', 'safety', 80, { body: '   ', subtitle: null })] }),
    );
    expect(plan).toEqual([]);
  });

  it('черновик секции пропускается, вид берётся один раз', () => {
    const plan = homeSectionPlan(
      content({
        ...fullContent(),
        homeSections: [
          makeEntry('home-sections', 'partners-draft', { kind: 'partners', sort: 90, is_published: false }),
          section('partners', 'partners', 95),
          section('partners-duplicate', 'partners', 120),
          // Вид, которого нет в HOME_SECTION_KINDS: CMS может прислать что угодно.
          makeEntry('home-sections', 'broken', { kind: 'unknown_kind' as HomeSectionKind, sort: 130, is_published: true }),
          makeEntry('home-sections', 'no-kind', { sort: 140 }),
        ],
      }),
    );
    expect(plan.map((item) => item.section.slug)).toEqual(['partners']);
  });
});

describe('данные секций главной', () => {
  it('услуги-группы не считаются позициями справочника', () => {
    expect(servicesWithGroup(fullContent().services).map((entry) => entry.slug)).toEqual([
      'prikurit-avto',
      'podvoz-benzina',
    ]);
  });

  it('цифры считаются по опубликованным записям, нулевые не выводятся', () => {
    expect(homeNumbers(content())).toEqual([]);
    const numbers = homeNumbers(fullContent());
    expect(numbers.map((item) => item.value)).toEqual([2, 1, 2, 1, 1, 1]);
  });

  it('вопросы без короткого ответа в секцию и FAQPage не попадают', () => {
    const items = homeFaqItems(
      content({
        faq: [
          makeEntry('faq', 'faq-1', { question: 'Сколько ждать?', answer_short: 'Около 40 минут' }),
          makeEntry('faq', 'faq-2', { question: 'Без ответа', answer_short: '  ' }),
        ],
      }),
    );
    expect(items).toEqual([{ question: 'Сколько ждать?', answer: 'Около 40 минут' }]);
  });

  it('пункты и шаги читаются из тела секции CMS', () => {
    expect(markdownBullets('- **Цена до выезда.** Называют заранее.\n- Без лишних шагов')).toEqual([
      { title: 'Цена до выезда.', text: 'Называют заранее.' },
      { title: null, text: 'Без лишних шагов' },
    ]);
    expect(markdownSteps('1. Выберите услугу\n2) Укажите город\nпросто текст')).toEqual([
      'Выберите услугу',
      'Укажите город',
    ]);
    expect(markdownBullets(null)).toEqual([]);
  });

  it('порядок по items из CMS, незнакомые slug-и пропускаются', () => {
    const entries = ['a', 'b', 'c'].map((slug) => ({ slug }));
    expect(orderBySlugs(['c', 'missing', 'a'], entries, (entry) => entry.slug).map((entry) => entry.slug)).toEqual([
      'c',
      'a',
      'b',
    ]);
    expect(orderBySlugs([], entries, (entry) => entry.slug)).toEqual(entries);
  });
});
