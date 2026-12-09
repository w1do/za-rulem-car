import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import NumbersSection from '../src/components/home/NumbersSection.astro';
import ReviewsSection from '../src/components/home/ReviewsSection.astro';
import WhyUsSection from '../src/components/home/WhyUsSection.astro';
import type { HomeSectionEntry, HomeSectionKind, HomeSectionValues, ReviewEntry } from '../src/lib/cms/collections';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import { homeNumbers } from '../src/lib/home';
import { makeCity, makeEntry } from './fixtures/cms';

/**
 * Группа 6 редизайна главной: тёмная секция с «выемкой», плавающая карточка
 * цифр и отзывы-сплит. Тест держит обещания, которые нельзя проверить глазами
 * на каждом прогоне: декор скрыт от вспомогательных технологий и не притворяется
 * заголовком, цифры и отзывы берутся только из CMS, пустые данные по-прежнему
 * не рисуют секцию.
 */
async function render(
  Component: Parameters<AstroContainer['renderToString']>[0],
  props: Record<string, unknown>,
): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(Component, { props });
}

function section(kind: HomeSectionKind, extra: HomeSectionValues = {}): HomeSectionEntry {
  return makeEntry('home-sections', kind, { kind, sort: 10, is_published: true, ...extra }, kind);
}

function siteContent(overrides: Partial<SiteContent> = {}): SiteContent {
  return { ...emptySiteContent(), ...overrides };
}

/** Опубликованные записи всех коллекций, из которых считаются цифры главной. */
function filledContent(): SiteContent {
  return siteContent({
    services: [
      makeEntry('services', 'tehpomosch', { name: 'Техпомощь', sort: 10 }),
      makeEntry('services', 'prikurit-avto', { name: 'Прикурить', parent_slug: 'tehpomosch', sort: 11 }),
      makeEntry('services', 'podvoz-benzina', { name: 'Бензин', parent_slug: 'toplivo', sort: 12 }),
    ],
    serviceCity: [makeEntry('service-city', 'moscow-prikurit-avto', { service: 'prikurit-avto', city: 'moscow' })],
    cities: [makeCity('moscow', 'Москва', 13_010_112)],
    fuelCards: [makeEntry('fuel-cards', 'lukoil', { name: 'Лукойл' })],
    roads: [makeEntry('roads', 'm-8', { code: 'm-8' })],
    faq: [makeEntry('faq', 'faq-1', { question: 'Сколько ждать?', answer_short: 'Около 40 минут' })],
  });
}

/** Числа, которых в данных нет: на странице их быть не должно. */
const FOREIGN_NUMBERS = ['96%', '30k+', '1,200+', 'SINCE 1980', 'NEXWASH'];

describe('WhyUsSection', () => {
  it('тёмный блок с выемкой, обратной линейкой и фото-«стадионом»', async () => {
    const html = await render(WhyUsSection, {
      section: section('why_us', {
        subtitle: 'Цену называют до выезда',
        body: '- **Цена до выезда.** Называют заранее.\n- **Мастер рядом.** Выезд по городу.',
      }),
      content: siteContent(),
    });

    expect(html).toContain('ruler--inverse');
    expect(html).toContain('media-mask--stadium');
    expect(html).toContain('Цену называют до выезда');
    expect(html).toContain('Мастер рядом');
    // Заголовок секции — единственный h2, пункты — h3
    expect((html.match(/<h2[\s>]/g) ?? []).length).toBe(1);
    expect((html.match(/<h3[\s>]/g) ?? []).length).toBe(2);
  });

  it('декоративный вход в секцию скрыт от вспомогательных технологий', async () => {
    const html = await render(WhyUsSection, {
      section: section('why_us', { body: '- **Пункт.** Текст.' }),
      content: siteContent(),
    });

    const entry = /<span class="why-us__entry"[^>]*>/.exec(html);
    expect(entry).not.toBeNull();
    expect(entry?.[0]).toContain('aria-hidden="true"');
    // Внутри выемки нет текста: она только заливка
    expect(html).toMatch(/<span class="why-us__entry"[^>]*><\/span>/);
  });

  it('фото берётся из медиа секции, без него — иллюстрация реестра', async () => {
    const withImage = await render(WhyUsSection, {
      section: section('why_us', {
        body: '- **Пункт.** Текст.',
        image: { id: 7, url: 'https://cdn.example/media/why-us.jpg', alt: 'Мастер помогает водителю' },
      }),
      content: siteContent(),
    });
    expect(withImage).toContain('https://cdn.example/media/why-us.jpg');
    expect(withImage).toContain('alt="Мастер помогает водителю"');

    const withoutImage = await render(WhyUsSection, {
      section: section('why_us', { body: '- **Пункт.** Текст.' }),
      content: siteContent(),
    });
    expect(withoutImage).toContain('/media/ill-map-navigation.svg');
  });

  it('без пунктов тела секция не рисуется', async () => {
    const html = await render(WhyUsSection, { section: section('why_us'), content: siteContent() });
    expect(html.trim()).toBe('');
  });

  it('не выводит чужих цифр и названий', async () => {
    const html = await render(WhyUsSection, {
      section: section('why_us', { body: '- **Пункт.** Текст.' }),
      content: siteContent(),
    });
    for (const fake of FOREIGN_NUMBERS) {
      expect(html, fake).not.toContain(fake);
    }
  });
});

describe('NumbersSection', () => {
  it('белая плавающая карточка с цифрой из CMS и шкалой из 16 столбиков', async () => {
    const content = filledContent();
    const numbers = homeNumbers(content);
    expect(numbers.length).toBeGreaterThan(1);
    const headline = numbers[0];

    const html = await render(NumbersSection, { section: section('numbers'), content });

    expect(html).toContain('floating-card--surface');
    expect(html).toContain('numbers__card');
    expect(html).toContain(headline?.label ?? '');
    // Цифра — ровно та, что посчитана по записям CMS
    expect(html).toContain(String(headline?.value ?? ''));

    const bars = html.match(/numbers__bar(?![a-z-])/g) ?? [];
    expect(bars).toHaveLength(16);
    const filled = html.match(/numbers__bar--filled/g) ?? [];
    expect(filled.length).toBeGreaterThan(0);
    expect(filled.length).toBeLessThan(16);
    // Шкала декоративная: от вспомогательных технологий скрыта
    const barsTag = /<div class="numbers__bars"[^>]*>/.exec(html);
    expect(barsTag?.[0]).toContain('aria-hidden="true"');
  });

  it('счётчик подписи равен числу показателей', async () => {
    const content = filledContent();
    const count = homeNumbers(content).length;
    const html = await render(NumbersSection, { section: section('numbers'), content });

    expect(html).toContain(`/${String(count).padStart(2, '0')}`);
  });

  it('аватары и подпись — только из опубликованных отзывов', async () => {
    const withoutReviews = await render(NumbersSection, {
      section: section('numbers'),
      content: filledContent(),
    });
    expect(withoutReviews).not.toContain('numbers__avatar');
    expect(withoutReviews).not.toContain('отзыв');

    const withReviews = await render(NumbersSection, {
      section: section('numbers'),
      content: siteContent({
        ...filledContent(),
        reviews: [
          makeEntry('reviews', 'review-1', { author: 'Иван Петров' }),
          makeEntry('reviews', 'review-2', { author: 'Анна' }),
        ],
      }),
    });
    expect(withReviews).toContain('numbers__avatar');
    expect(withReviews).toContain('ИП');
    expect(withReviews).toContain('2 отзыва');
  });

  it('остальные цифры — строками моно-списка, без выдуманных значений', async () => {
    const content = filledContent();
    const numbers = homeNumbers(content);
    const html = await render(NumbersSection, { section: section('numbers'), content });

    const rows = html.match(/numbers__row-value/g) ?? [];
    expect(rows).toHaveLength(numbers.length - 1);
    for (const fake of FOREIGN_NUMBERS) {
      expect(html, fake).not.toContain(fake);
    }
  });

  it('без данных секция не рисуется', async () => {
    const html = await render(NumbersSection, { section: section('numbers'), content: siteContent() });
    expect(html.trim()).toBe('');
  });
});

describe('ReviewsSection', () => {
  const reviews = [
    makeEntry('reviews', 'review-1', {
      author: 'Иван Петров',
      city: 'moscow',
      service: 'prikurit-avto',
      rating: 5,
      text: 'Приехали за 25 минут и запустили двигатель. Цену назвали до выезда, доплат не было.',
      date: '2026-12-01T09:00:00+00:00',
      source: 'yandex',
    }),
    makeEntry('reviews', 'review-2', { author: 'Анна', text: 'Помогли на трассе ночью.' }),
  ];

  function content(reviewEntries: readonly ReviewEntry[] = reviews): SiteContent {
    return siteContent({
      ...filledContent(),
      reviews: reviewEntries,
      cities: [makeCity('moscow', 'Москва', 13_010_112)],
    });
  }

  it('сплит: двухтонная цитата, характеристики и имя с таблеткой города', async () => {
    const html = await render(ReviewsSection, {
      section: section('reviews'),
      content: content([reviews[0]!]),
    });

    expect(html).toContain('<figure');
    expect(html).toContain('<blockquote');
    expect(html).toContain('review__quote-lead');
    expect(html).toContain('review__quote-strong');
    expect(html).toContain('Приехали за 25 минут');
    expect(html).toContain('Цену назвали до выезда');
    expect(html).toContain('Оценка 5 из 5');
    expect(html).toContain('Яндекс Карты');
    expect(html).toContain('Иван Петров');
    expect(html).toContain('Москва');
    expect(html).toContain('media-mask--rounded');
  });

  it('цитата не обрезается: длинный текст попадает в разметку целиком', async () => {
    const longText =
      'Ехали из Симферополя в Севастополь, на подъезде к Бахчисараю кончился бензин. ' +
      'Позвонил, назвал километр трассы и направление — привезли канистру за сорок минут, ' +
      'помогли залить и проводили до ближайшей АЗС, где заправил полный бак и поехал дальше.';
    const html = await render(ReviewsSection, {
      section: section('reviews'),
      content: content([makeEntry('reviews', 'review-long', { author: 'Сергей', text: longText })]),
    });

    expect(html).toContain('проводили до ближайшей АЗС');
    expect(html).toContain('заправил полный бак и поехал дальше');
  });

  it('стрелки карусели — ссылки на соседний слайд, с доступным именем', async () => {
    const html = await render(ReviewsSection, { section: section('reviews'), content: content() });

    expect(html).toContain('aria-label="Следующий отзыв"');
    expect(html).toContain('aria-label="Предыдущий отзыв"');
    expect(html).toContain('href="#review-review-1"');
    expect(html).toContain('href="#review-review-2"');
    expect(html).toContain('role="group"');
  });

  it('из одного отзыва стрелок нет', async () => {
    const html = await render(ReviewsSection, {
      section: section('reviews'),
      content: content([reviews[0]!]),
    });

    expect(html).not.toContain('Следующий отзыв');
    expect(html).not.toContain('review__controls');
  });

  it('отзыв без текста и пустая коллекция секцию не рисуют', async () => {
    const withoutText = await render(ReviewsSection, {
      section: section('reviews'),
      content: content([makeEntry('reviews', 'review-empty', { author: 'Пётр' })]),
    });
    expect(withoutText.trim()).toBe('');

    const empty = await render(ReviewsSection, { section: section('reviews'), content: content([]) });
    expect(empty.trim()).toBe('');
  });

  it('чужих отзывов и цитат не выводит', async () => {
    const html = await render(ReviewsSection, { section: section('reviews'), content: content() });
    for (const fake of FOREIGN_NUMBERS) {
      expect(html, fake).not.toContain(fake);
    }
  });
});
