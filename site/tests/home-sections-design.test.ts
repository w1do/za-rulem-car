import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import reactSsr from '@astrojs/react/server.js';
import BlogSection from '../src/components/home/BlogSection.astro';
import CasesSection from '../src/components/home/CasesSection.astro';
import CitiesSection from '../src/components/home/CitiesSection.astro';
import FaqSection from '../src/components/home/FaqSection.astro';
import PartnersSection from '../src/components/home/PartnersSection.astro';
import SafetySection from '../src/components/home/SafetySection.astro';
import Primitives from '../src/pages/dev/primitives.astro';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import type { HomeSectionEntry, HomeSectionKind } from '../src/lib/cms/collections';
import { homeFaqItems } from '../src/lib/home';
import { faqPageJsonLd } from '../src/lib/seo';
import { makeCategory, makeCity, makeEntry, makePost } from './fixtures/cms';

/**
 * Секции группы 10 — FAQ, блог, партнёры, кейсы, безопасность и города — на
 * общей дизайн-системе: моно-надзаголовок, двухтонный `h2`, карточки на обводке,
 * кнопка-стрелка для «все …», декор вне дерева доступности. Тест держит разметку:
 * заголовок один, слова заголовка те же, что в CMS, декор скрыт, пустые данные
 * не рисуют блок. Плюс витрина `/dev/primitives` закрыта в production-сборке.
 */
type SectionComponent = Parameters<AstroContainer['renderToString']>[0];

const SECTION_FILES = [
  'CtaSection.astro',
  'FaqSection.astro',
  'BlogSection.astro',
  'PartnersSection.astro',
  'CasesSection.astro',
  'SafetySection.astro',
  'CitiesSection.astro',
] as const;

const COMPONENTS_DIR = fileURLToPath(new URL('../src/components/home/', import.meta.url));

function sectionEntry(
  slug: string,
  kind: HomeSectionKind,
  title: string,
  values: Partial<HomeSectionEntry['values']> = {},
): HomeSectionEntry {
  return makeEntry('home-sections', slug, { kind, sort: 10, is_published: true, ...values }, title);
}

function siteContent(overrides: Partial<SiteContent> = {}): SiteContent {
  return { ...emptySiteContent(), ...overrides };
}

/** Опубликованные данные всех коллекций, которые заполняют секции группы 10. */
function fullContent(): SiteContent {
  return siteContent({
    services: [makeEntry('services', 'prikurit-avto', { name: 'Прикурить авто', parent_slug: 'tehpomosch' })],
    cities: [
      makeCity('moscow', 'Москва', 13_010_112, { region_name: 'Москва' }),
      makeCity('kazan', 'Казань', 1_308_660, { region_name: 'Татарстан' }),
    ],
    categories: [makeCategory(7, 'trassy', 'Трассы')],
    partners: [
      makeEntry('partners', 'evakuaciya', {
        name: 'Эвакуация',
        description: 'Круглосуточный выезд',
        discount: '−15 %',
      }),
    ],
    cases: [
      makeEntry('cases', 'case-1', {
        city: 'moscow',
        service: 'prikurit-avto',
        problem: 'Встал на обочине',
        price: 250_000,
        duration_minutes: 40,
      }),
    ],
    faq: [
      makeEntry('faq', 'faq-1', { question: 'Сколько ждать мастера?', answer_short: 'Около 40 минут' }),
      makeEntry('faq', 'faq-2', { question: 'Куда приезжает мастер?', answer_short: 'К месту поломки' }),
    ],
    posts: [
      makePost('kak-prikurit-avto', 'Как прикурить авто', {
        primary_category_id: 7,
        seo: {
          title: null,
          description: 'Пошаговая инструкция для водителя',
          canonical: null,
          robots: null,
          og_title: null,
          og_description: null,
          og_image: null,
        },
      }),
    ],
  });
}

async function render(component: SectionComponent, props: Record<string, unknown>): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(component, { props });
}

async function renderSection(
  component: SectionComponent,
  kind: HomeSectionKind,
  title: string,
  content: SiteContent = fullContent(),
  values: Partial<HomeSectionEntry['values']> = {},
): Promise<string> {
  return render(component, { section: sectionEntry(kind, kind, title, values), content });
}

/** Двухтонный заголовок: ровно один `h2`, начало приглушённое, конец тёмный. */
function expectTwoToneHeading(html: string, prefix: string, title: string): void {
  const headings = html.match(/<h2[\s>]/g) ?? [];
  expect(headings.length, 'на секции один h2').toBe(1);
  expect(html).not.toMatch(/<h1[\s>]/);

  const lead = new RegExp(`class="${prefix}__title-lead"`).test(html);
  const tail = new RegExp(`class="${prefix}__title-tail"`).test(html);
  expect(lead || tail, 'двухтонный заголовок размечается').toBe(true);

  // Слова заголовка не меняются и не дублируются: начало + конец = заголовок CMS.
  const leadText = new RegExp(`class="${prefix}__title-lead"[^>]*>([^<]*)<`).exec(html)?.[1] ?? '';
  const tailText = new RegExp(`class="${prefix}__title-tail"[^>]*>([^<]*)<`).exec(html)?.[1] ?? '';
  expect(`${leadText} ${tailText}`.trim()).toBe(title);
}

describe('секции группы 10 на дизайн-системе', () => {
  const sections: ReadonlyArray<{
    kind: HomeSectionKind;
    component: SectionComponent;
    prefix: string;
    title: string;
    values?: Partial<HomeSectionEntry['values']>;
  }> = [
    { kind: 'faq', component: FaqSection, prefix: 'faq-block', title: 'Частые вопросы о помощи на дороге' },
    { kind: 'blog', component: BlogSection, prefix: 'blog-block', title: 'Статьи для водителей' },
    { kind: 'partners', component: PartnersSection, prefix: 'partners-block', title: 'Партнёры и скидки' },
    { kind: 'cases', component: CasesSection, prefix: 'cases-block', title: 'Кейсы помощи на дороге' },
    {
      kind: 'safety',
      component: SafetySection,
      prefix: 'safety-block',
      title: 'Безопасность на дороге',
      // Тело секции — единственный источник её пунктов: без него блок не рисуется.
      values: { body: '- Включите аварийку.\n- **Выставьте знак.** На расстоянии 15 метров.' },
    },
    { kind: 'cities', component: CitiesSection, prefix: 'cities-block', title: 'Города, где мы работаем' },
  ];

  for (const item of sections) {
    it(`${item.kind}: моно-надзаголовок, двухтонный h2 и декор вне дерева доступности`, async () => {
      const html = await renderSection(item.component, item.kind, item.title, fullContent(), item.values);

      expect(html).toContain('mono-label');
      expectTwoToneHeading(html, item.prefix, item.title);
      // Линейка, фоновый слой и иконки-стрелки скрыты от вспомогательных технологий
      expect(html).toContain('ruler');
      expect(html).toContain('aria-hidden="true"');
    });
  }

  it('видимый текст h2 — заголовок CMS целиком, строки не склеиваются', async () => {
    // Теги вырезаем без подстановки пробела: склейка строк тогда видна, а не маскируется.
    for (const item of sections) {
      const html = await renderSection(item.component, item.kind, item.title, fullContent(), item.values);
      const heading = /<h2[^>]*>([\s\S]*?)<\/h2>/u.exec(html)?.[1] ?? '';
      const text = heading.replace(/<[^>]*>/gu, '').replace(/\s+/gu, ' ').trim();

      expect(text, item.kind).toBe(item.title);
    }
  });

  it('кнопка-стрелка стоит на ссылке «все …» каждой секции с такой ссылкой', async () => {
    const expectations: ReadonlyArray<{ component: SectionComponent; kind: HomeSectionKind; href: string }> = [
      { component: FaqSection, kind: 'faq', href: '/voprosy' },
      { component: BlogSection, kind: 'blog', href: '/blog' },
      { component: PartnersSection, kind: 'partners', href: '/partners' },
      { component: CitiesSection, kind: 'cities', href: '/goroda' },
    ];

    for (const { component, kind, href } of expectations) {
      const html = await renderSection(component, kind, 'Заголовок секции');

      expect(html, href).toContain('button--arrow');
      expect(html, href).toContain(`href="${href}"`);
    }
  });

  it('без данных секция не рисуется', async () => {
    const empty = siteContent();
    const html = await renderSection(FaqSection, 'faq', 'Вопросы', empty);
    const blog = await renderSection(BlogSection, 'blog', 'Блог', empty);
    const partners = await renderSection(PartnersSection, 'partners', 'Партнёры', empty);
    const cases = await renderSection(CasesSection, 'cases', 'Кейсы', empty);
    const cities = await renderSection(CitiesSection, 'cities', 'Города', empty);
    const safety = await renderSection(SafetySection, 'safety', 'Безопасность', empty);

    for (const [name, out] of Object.entries({ faq: html, blog, partners, cases, cities, safety })) {
      expect(out, name).not.toContain('<section');
    }
  });
});

describe('FAQ: видимые вопросы те же, что в FAQPage', () => {
  it('вопросов в разметке столько же, сколько в JSON-LD главной', async () => {
    const content = fullContent();
    const html = await renderSection(FaqSection, 'faq', 'Частые вопросы о помощи на дороге', content);
    const items = homeFaqItems(content).slice(0, 8);

    expect(html.match(/<details/g)?.length ?? 0).toBe(items.length);

    const jsonLd = faqPageJsonLd(items) as { mainEntity: ReadonlyArray<{ name: string }> };
    for (const question of jsonLd.mainEntity) {
      expect(html).toContain(question.name);
    }
  });

  it('вопрос остаётся раскрывающимся details/summary', async () => {
    const html = await renderSection(FaqSection, 'faq', 'Вопросы и ответы');

    expect(html).toContain('<details');
    expect(html).toContain('<summary');
  });
});

describe('города и кейсы: данные из CMS, без выдуманных чисел', () => {
  it('плитка города ведёт на городскую страницу и показывает регион', async () => {
    const html = await renderSection(CitiesSection, 'cities', 'Города, где мы работаем');

    expect(html).toContain('href="/moscow"');
    expect(html).toContain('Москва');
    expect(html).toContain('Татарстан');
    expect(html).toContain('cities__arrow');
  });

  it('кейс показывает место, длительность и цену из записи', async () => {
    const html = await renderSection(CasesSection, 'cases', 'Кейсы помощи на дороге');

    expect(html).toContain('Москва · Прикурить авто');
    expect(html).toContain('40 мин');
    expect(html).toContain('cases__meta');
  });
});

describe('только токены дизайн-системы', () => {
  it('в секциях и витрине нет литералов цветов и шрифтов', () => {
    for (const file of [...SECTION_FILES, 'dev/primitives.astro']) {
      const path = file.startsWith('dev/')
        ? fileURLToPath(new URL(`../src/pages/${file}`, import.meta.url))
        : `${COMPONENTS_DIR}${file}`;
      const source = readFileSync(path, 'utf8');

      expect(source, `${file}: цвет только из токена`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(source, `${file}: без rgb/rgba литералов`).not.toMatch(/\brgba?\(/);
      expect(source, `${file}: шрифт только из токена`).not.toMatch(/font-family:\s*['"]/);
    }
  });
});

describe('витрина /dev/primitives', () => {
  async function renderPage(): Promise<{ status: number; html: string }> {
    // Полная страница тянет React-остров шапки: контейнеру нужен SSR-рендерер react.
    const container = await AstroContainer.create({ renderers: [{ name: '@astrojs/react', ssr: reactSsr }] });
    const response = await container.renderToResponse(Primitives);
    return { status: response.status, html: await response.text() };
  }

  it('в dev отдаётся как витрина и закрыта от индексации', async () => {
    const { status, html } = await renderPage();

    expect(status).toBe(200);
    expect(html).toContain('Примитивы дизайн-системы');
    expect(html).toContain('noindex');
  });

  it('в production-сборке отвечает 404 и не отдаёт витрину', async () => {
    vi.stubEnv('PROD', true);
    try {
      const { status, html } = await renderPage();

      expect(status).toBe(404);
      expect(html).not.toContain('demo-grid');
      expect(html).not.toContain('RulerDivider');
      expect(html).toContain('Страница не найдена');
      expect(html).toContain('noindex');
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
