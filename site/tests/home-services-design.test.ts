import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import RoadHelpSection from '../src/components/home/RoadHelpSection.astro';
import ServiceHeading from '../src/components/home/ServiceHeading.astro';
import ServicesSection from '../src/components/home/ServicesSection.astro';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import type { HomeSectionEntry, HomeSectionKind, ServiceEntry } from '../src/lib/cms/collections';
import { DEFAULT_CITY_SLUG } from '../src/lib/cities';
import { formatRublesPrefix } from '../src/lib/format';
import { routes } from '../src/lib/routes';
import { makeCity, makeEntry } from './fixtures/cms';

/**
 * Группа 5 «Интро и услуги»: двухтонный заголовок, фото в маске, «стеклянная»
 * таблетка, ряд из трёх, статичная сетка карточек услуг. Тест держит то, что
 * нельзя проверить глазами: заголовок — один `h2` и текст в нём ровно из CMS,
 * декор скрыт от читалки, сетка идёт в порядке `items` секции, ветка услуги
 * остаётся тегом карточки, а бегущих лент в проекте больше нет.
 */
type SectionComponent = Parameters<AstroContainer['renderToString']>[0];

const COMPONENTS_DIR = fileURLToPath(new URL('../src/components/home/', import.meta.url));
const SERVICES_DIR = fileURLToPath(new URL('../src/components/services/', import.meta.url));

const SECTION_FILES = [
  'RoadHelpSection.astro',
  'ServicesSection.astro',
  'ServiceHeading.astro',
] as const;

/** Общие с хабом услуг файлы карточки и сетки: свои стили и без анимаций. */
const SHARED_FILES = ['ServiceCard.astro', 'ServiceGrid.astro'] as const;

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

/** Услуги двух веток с подписанными группами — так они лежат в CMS. */
function servicesContent(): SiteContent {
  return siteContent({
    services: [
      makeEntry(
        'services',
        'tehpomosch',
        { name: 'Техпомощь на дороге', short_name: 'Техпомощь', parent_slug: null },
        'Техпомощь на дороге',
      ),
      makeEntry(
        'services',
        'prikurit-avto',
        {
          name: 'Прикурить авто',
          short_name: 'Прикурить',
          parent_slug: 'tehpomosch',
          description: 'Запуск от внешнего источника',
        },
        'Прикурить авто',
      ),
      makeEntry(
        'services',
        'otogrev-avto',
        { name: 'Отогрев авто', short_name: 'Отогрев', parent_slug: 'tehpomosch' },
        'Отогрев авто',
      ),
      makeEntry(
        'services',
        'toplivo',
        { name: 'Доставка топлива', short_name: 'Топливо', parent_slug: null },
        'Доставка топлива',
      ),
      makeEntry(
        'services',
        'podvoz-benzina',
        { name: 'Подвоз бензина', short_name: 'Бензин', parent_slug: 'toplivo', price_from: 120_000 },
        'Подвоз бензина',
      ),
    ],
    serviceCity: [makeEntry('service-city', 'moscow-prikurit-avto', { service: 'prikurit-avto', city: 'moscow' })],
    cities: [makeCity('moscow', 'Москва', 13_010_112)],
  });
}

/** Длинная ветка услуг: сетка не должна тянуться бесконечной «простынёй». */
function manyServicesContent(count: number): SiteContent {
  const services: ServiceEntry[] = [
    makeEntry(
      'services',
      'tehpomosch',
      { name: 'Техпомощь на дороге', short_name: 'Техпомощь', parent_slug: null },
      'Техпомощь на дороге',
    ),
  ];
  for (let index = 1; index <= count; index += 1) {
    services.push(
      makeEntry(
        'services',
        `usluga-${index}`,
        { name: `Услуга ${index}`, short_name: `Услуга ${index}`, parent_slug: 'tehpomosch' },
        `Услуга ${index}`,
      ),
    );
  }
  return siteContent({ services });
}

async function render(Component: SectionComponent, props: Record<string, unknown>): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(Component, { props });
}

function textOf(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gu, ' ')
    .replace(/<[^>]*>/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
}

function sectionSource(file: (typeof SECTION_FILES)[number]): string {
  return readFileSync(`${COMPONENTS_DIR}${file}`, 'utf8');
}

function sharedSource(file: (typeof SHARED_FILES)[number]): string {
  return readFileSync(`${SERVICES_DIR}${file}`, 'utf8');
}

describe('ServiceHeading', () => {
  it('делит заголовок по двоеточию: приглушённая строка идёт первой', async () => {
    const html = await render(ServiceHeading, { title: 'Услуги: техпомощь и топливо' });

    expect(html).toContain('service-heading__head');
    expect(html).toContain('service-heading__tail');
    expect(html).toMatch(/service-heading__head[^>]*>Услуги:/u);
    expect(html).toMatch(/service-heading__tail[^>]*>техпомощь и топливо/u);
  });

  it('без двоеточия режет заголовок на две ровные строки и сохраняет текст целиком', async () => {
    const html = await render(ServiceHeading, { title: 'Помощь на трассе' });

    expect(html).toMatch(/service-heading__head[^>]*>Помощь/u);
    expect(html).toMatch(/service-heading__tail[^>]*>на трассе/u);
    expect(textOf(html)).toBe('Помощь на трассе');
  });

  it('одно слово остаётся одной строкой без пустой второй', async () => {
    const html = await render(ServiceHeading, { title: 'Услуги' });

    expect(html).toContain('service-heading__head');
    expect(html).not.toContain('service-heading__tail');
  });

  it('видимый текст заголовка — заголовок CMS целиком, строки не склеиваются', async () => {
    const html = await render(ServiceHeading, { title: 'Услуги: техпомощь и топливо' });
    // Теги вырезаем без подстановки пробела: склейка строк видна, а не маскируется.
    const heading = /<h2[^>]*>([\s\S]*?)<\/h2>/u.exec(html)?.[1] ?? '';
    const text = heading.replace(/<[^>]*>/gu, '').replace(/\s+/gu, ' ').trim();

    expect(text).toBe('Услуги: техпомощь и топливо');
  });

  it('это единственный заголовок блока, других уровней нет', async () => {
    const html = await render(ServiceHeading, { title: 'Помощь на трассе' });

    expect(html).toContain('<h2');
    expect(html).not.toMatch(/<h[13-6][\s>]/u);
  });
});

describe('секция «Помощь на трассе»', () => {
  const sections = () => ({
    section: sectionEntry('road-help', 'road_help', 'Помощь на трассе', {
      subtitle: 'Сообщите километр, направление и ближайший съезд',
      body: 'На трассе включите аварийку и выставьте знак',
    }),
    content: servicesContent(),
  });

  it('заголовок двухтонный, тексты — из записи CMS', async () => {
    const html = await render(RoadHelpSection, sections());

    expect(html).toMatch(/service-heading__head[^>]*>Помощь/u);
    expect(html).toMatch(/service-heading__tail[^>]*>на трассе/u);
    expect(html).toContain('Сообщите километр, направление и ближайший съезд');
    expect(html).toContain('На трассе включите аварийку и выставьте знак');
  });

  it('фото стоит в маске со скруглением, на нём «стеклянная» таблетка-ссылка', async () => {
    const html = await render(RoadHelpSection, sections());

    expect(html).toContain('media-mask--rounded');
    expect(html).toContain('road-help__photo');
    expect(html).toContain('road-help__tag');
    expect(html).toContain('Разборы трасс');
    expect(html).toContain(`href="${routes.routeHub()}"`);
  });

  it('ряд из трёх: иллюстрация, белая карточка с иконкой в круге, карточка с кнопкой', async () => {
    const html = await render(RoadHelpSection, sections());

    expect(html.match(/class="road-help__cell(?: road-help__cell--photo)?"/gu)?.length).toBe(3);
    expect(html).toContain('road-help__cell--photo');
    expect(html).toContain('road-help__icon');
    expect(html).toContain('Техпомощь на дороге');
    expect(html).toContain('Выезд мастера к месту стоянки');
    expect(html).toContain('Подвоз топлива');
    expect(html).toContain('Бензин и дизель в канистрах');
    expect(html).toContain('Выбрать услугу');
    /* Города в фикстуре нет для ветки топлива: ссылка ведёт на ветку города по умолчанию */
    expect(html).toContain(`href="${routes.cityServicesGroup(DEFAULT_CITY_SLUG, 'toplivo')}"`);
    expect(html).toContain(`href="${routes.cityServicesGroup(DEFAULT_CITY_SLUG, 'tehpomosch')}"`);
  });

  it('иллюстрация-фото и стрелки со счётчиком — декор вне дерева доступности', async () => {
    const html = await render(RoadHelpSection, sections());

    expect(html).toMatch(/road-help__cell road-help__cell--photo" aria-hidden="true"/u);
    expect(html).toMatch(/road-help__controls" aria-hidden="true"/u);
    expect(html).toContain('/01');
    /* Рядом с декором нет второго заголовка: h2 один */
    expect(html.match(/<h2[\s>]/gu)?.length).toBe(1);
  });

  it('без текста из CMS секция не рисуется', async () => {
    const html = await render(RoadHelpSection, {
      section: sectionEntry('road-help', 'road_help', 'Помощь на трассе'),
      content: emptySiteContent(),
    });

    expect(textOf(html)).toBe('');
    expect(html).not.toContain('road-help__grid');
  });
});

describe('секция услуг', () => {
  const sections = () => ({
    section: sectionEntry('services', 'services', 'Услуги: техпомощь и топливо', {
      subtitle: 'Восемь видов техпомощи и доставка бензина или дизеля',
    }),
    content: servicesContent(),
  });

  it('одна сетка вместо лент: карточки лежат в единственном списке', async () => {
    const html = await render(ServicesSection, sections());

    expect(html).toContain('service-grid');
    expect(html.match(/<ul[\s>]/gu)?.length).toBe(1);
    /* В фикстуре три услуги-позиции: две ветки в сетку не попадают */
    expect(html.match(/class="service-card"/gu)?.length).toBe(3);
    expect(html).not.toContain('services-carousel');
    expect(html).not.toContain('role="group"');
  });

  it('бегущих лент в проекте больше нет: ни острова, ни его стилей', () => {
    expect(existsSync(`${COMPONENTS_DIR}ServicesCarousels.tsx`)).toBe(false);
    expect(existsSync(`${COMPONENTS_DIR}ServicesCarousels.css`)).toBe(false);
    for (const file of SECTION_FILES) {
      expect(sectionSource(file), `${file}: без анимации лент`).not.toContain('@keyframes');
    }
  });

  it('порядок карточек задаёт `items` секции', async () => {
    const html = await render(ServicesSection, {
      section: sectionEntry('services', 'services', 'Услуги: техпомощь и топливо', {
        items: 'podvoz-benzina, prikurit-avto',
      }),
      content: servicesContent(),
    });
    const benzine = html.search(/service-card__title[^>]*>Бензин/u);
    const jumpstart = html.search(/service-card__title[^>]*>Прикурить/u);

    expect(benzine).toBeGreaterThan(-1);
    expect(jumpstart).toBeGreaterThan(-1);
    expect(benzine).toBeLessThan(jumpstart);
    expect(html).not.toContain('Отогрев');
  });

  it('карточка: иконка, стрелка, пилюля-тег ветки, заголовок и описание', async () => {
    const html = await render(ServicesSection, sections());

    expect(html).toContain('service-card__icon');
    expect(html).toMatch(/service-card__arrow" aria-hidden="true"/u);
    /* Тег ветки — короткое название группы из CMS (`short_name`) */
    expect(html).toMatch(/service-card__tag[^>]*>Техпомощь</u);
    expect(html).toMatch(/service-card__tag[^>]*>Топливо</u);
    expect(html).toContain('Прикурить');
    expect(html).toContain('Запуск от внешнего источника');
  });

  it('ссылки: страница услуги в городе, иначе ветка услуг города', async () => {
    const html = await render(ServicesSection, sections());

    expect(html).toContain(`href="${routes.serviceInCity('moscow', 'tehpomosch', 'prikurit-avto')}"`);
    /* У «подвоза бензина» страницы услуги в городе нет — ведём на ветку города */
    expect(html).toContain(`href="${routes.cityServicesGroup(DEFAULT_CITY_SLUG, 'toplivo')}"`);
  });

  it('цена — моно-текстом и только когда она есть в CMS', async () => {
    const html = await render(ServicesSection, sections());
    const price = formatRublesPrefix(120_000);

    expect(price).not.toBeNull();
    expect(html).toContain(price ?? '');
    expect(html.match(/service-card__price/gu)?.length).toBe(1);
  });

  it('сетка не растягивается: карточек не больше шестнадцати', async () => {
    const html = await render(ServicesSection, {
      section: sectionEntry('services', 'services', 'Услуги: техпомощь и топливо'),
      content: manyServicesContent(20),
    });

    expect(html.match(/class="service-card"/gu)?.length).toBe(16);
    expect(html).toContain(`href="${routes.cityServices(DEFAULT_CITY_SLUG)}"`);
  });

  it('заголовок двухтонный и один, лид — из subtitle CMS, надзаголовок — моно-пилюля', async () => {
    const html = await render(ServicesSection, sections());

    expect(html).toMatch(/service-heading__head[^>]*>Услуги:/u);
    expect(html).toMatch(/service-heading__tail[^>]*>техпомощь и топливо/u);
    expect(html).toContain('Восемь видов техпомощи и доставка бензина или дизеля');
    expect(html.match(/<h2[\s>]/gu)?.length).toBe(1);
    expect(html).toContain('mono-label');
    expect(html).toMatch(/mono-label[^>]*>[\s\S]*?Услуги/u);
  });

  it('кнопка «Все услуги города» остаётся — таблеткой со стрелкой под сеткой', async () => {
    const html = await render(ServicesSection, sections());

    expect(html).toContain('Все услуги города');
    expect(html).toContain('button--arrow');
    expect(html).toContain(`href="${routes.cityServices(DEFAULT_CITY_SLUG)}"`);
  });

  it('без услуг блок в разметку не попадает', async () => {
    const html = await render(ServicesSection, {
      section: sectionEntry('services', 'services', 'Услуги: техпомощь и топливо'),
      content: emptySiteContent(),
    });

    expect(textOf(html)).toBe('');
    expect(html).not.toContain('service-grid');
  });

  it('услуга вне items секции в сетку не попадает', async () => {
    const html = await render(ServicesSection, {
      section: sectionEntry('services', 'services', 'Услуги: техпомощь и топливо', { items: 'otogrev-avto' }),
      content: servicesContent(),
    });

    expect(html).toContain('Отогрев');
    expect(html).not.toContain('Прикурить');
  });
});

describe('сетка, состояния и токены', () => {
  it('сетка в четыре колонки с зазором из токена', () => {
    const source = sharedSource('ServiceGrid.astro');

    expect(source).toContain('grid-template-columns: repeat(4, minmax(0, 1fr))');
    expect(source).toMatch(/\.service-grid\s*\{[^}]*gap:\s*var\(--space-4\)/u);
    expect(source).toMatch(/\.service-grid\s*\{[^}]*list-style:\s*none/u);
  });

  it('главная берёт общую сетку, а не держит свою копию карточек', () => {
    const source = sectionSource('ServicesSection.astro');

    expect(source).toContain("from '@/components/services/ServiceGrid.astro'");
    /* Разметку карточки главная не дублирует: ни `<a class="service-card"`, ни старого списка */
    expect(source).not.toContain('class="service-card"');
    expect(source).not.toContain('<ul class="service-grid"');
  });

  it('наведение и фокус: белая карточка, акцентная рамка, акцентный бейдж стрелки', () => {
    const source = sharedSource('ServiceCard.astro');

    expect(source).toMatch(
      /\.service-card:hover,\s*\.service-card:focus-visible\s*\{[^}]*border-color:\s*var\(--color-accent\)/u,
    );
    expect(source).toMatch(
      /\.service-card:hover,\s*\.service-card:focus-visible\s*\{[^}]*background:\s*var\(--color-surface\)/u,
    );
    expect(source).toMatch(
      /\.service-card:hover \.service-card__arrow,\s*\.service-card:focus-visible \.service-card__arrow\s*\{[^}]*background:\s*var\(--color-accent\)/u,
    );
  });

  it('карточка держит геометрию референса: радиус, отступы, иконка', () => {
    const source = sharedSource('ServiceCard.astro');

    expect(source).toMatch(/\.service-card\s*\{[^}]*padding:\s*var\(--card-padding\)/u);
    expect(source).toMatch(/\.service-card\s*\{[^}]*border-radius:\s*var\(--radius-card-16\)/u);
    expect(source).toMatch(/\.service-card__icon\s*\{[^}]*inline-size:\s*44px/u);
  });

  it('в файлах группы нет литералов цветов, радиусов и шрифтов', () => {
    const files: readonly (readonly [string, string])[] = [
      ...SECTION_FILES.map((file) => [file, sectionSource(file)] as const),
      ...SHARED_FILES.map((file) => [file, sharedSource(file)] as const),
    ];
    for (const [file, source] of files) {

      expect(source, `${file}: цвет только из токена`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(source, `${file}: без rgb/rgba литералов`).not.toMatch(/\brgba?\(/u);
      expect(source, `${file}: шрифт только из токена`).not.toMatch(/font-family:\s*['"]/u);
      expect(source, `${file}: радиус только из токена`).not.toMatch(/border-radius:\s*\d/u);
    }
  });

  it('приглушённая строка заголовка набрана токеном --color-muted', () => {
    const source = sectionSource('ServiceHeading.astro');

    expect(source).toMatch(/\.service-heading__head\s*\{\s*color:\s*var\(--color-muted\)/u);
  });
});
