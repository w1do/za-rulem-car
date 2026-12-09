import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import reactSsr from '@astrojs/react/server.js';
import RoadHelpSection from '../src/components/home/RoadHelpSection.astro';
import ServiceHeading from '../src/components/home/ServiceHeading.astro';
import ServicesSection from '../src/components/home/ServicesSection.astro';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import type { HomeSectionEntry, HomeSectionKind } from '../src/lib/cms/collections';
import { DEFAULT_CITY_SLUG } from '../src/lib/cities';
import { routes } from '../src/lib/routes';
import { makeCity, makeEntry } from './fixtures/cms';

/**
 * Группа 5 «Интро и услуги»: двухтонный заголовок, фото в маске, «стеклянная»
 * таблетка, ряд из трёх, карточки услуг с тегом и крупным индексом. Тест держит
 * то, что видно на скриншоте и что нельзя проверить глазами: заголовок — один
 * `h2` и текст в нём ровно из CMS, декор скрыт от читалки, лента сохраняет две
 * строки с движением в разные стороны, а пустые данные не рисуют блок.
 */
type SectionComponent = Parameters<AstroContainer['renderToString']>[0];

const COMPONENTS_DIR = fileURLToPath(new URL('../src/components/home/', import.meta.url));

const SECTION_FILES = [
  'RoadHelpSection.astro',
  'ServicesSection.astro',
  'ServiceHeading.astro',
  'ServicesCarousels.css',
  'ServicesCarousels.tsx',
] as const;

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
        { name: 'Прикурить авто', short_name: 'Прикурить', parent_slug: 'tehpomosch', description: 'Запуск от внешнего источника' },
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
        { name: 'Подвоз бензина', short_name: 'Бензин', parent_slug: 'toplivo' },
        'Подвоз бензина',
      ),
    ],
    serviceCity: [makeEntry('service-city', 'moscow-prikurit-avto', { service: 'prikurit-avto', city: 'moscow' })],
    cities: [makeCity('moscow', 'Москва', 13_010_112)],
  });
}

async function render(
  Component: SectionComponent,
  props: Record<string, unknown>,
): Promise<string> {
  // Секция услуг тянет React-остров ленты: контейнеру нужен SSR-рендерер react.
  const container = await AstroContainer.create({ renderers: [{ name: '@astrojs/react', ssr: reactSsr }] });
  return container.renderToString(Component, { props });
}

function textOf(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gu, ' ')
    .replace(/<[^>]*>/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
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

  it('две ленты в разные стороны, подписи строк — названия веток из CMS', async () => {
    const html = await render(ServicesSection, sections());

    expect(html).toContain('services-carousel__track--right');
    expect(html).toContain('services-carousel__track--left');
    expect(html).toContain('aria-label="Техпомощь на дороге"');
    expect(html).toContain('aria-label="Доставка топлива"');
  });

  it('карточка: таблетка-тег ветки, заголовок, крупный индекс и стрелка ↗', async () => {
    const html = await render(ServicesSection, sections());

    expect(html).toContain('services-carousel__tag');
    /* Таблетка-тег — короткое название ветки из CMS (`short_name`) */
    expect(html).toMatch(/services-carousel__tag[^>]*>Техпомощь</u);
    expect(html).toMatch(/services-carousel__tag[^>]*>Топливо</u);
    expect(html).toContain('Прикурить');
    expect(html).toMatch(/services-carousel__index" aria-hidden="true">01</u);
    expect(html).toMatch(/services-carousel__index" aria-hidden="true">02</u);
    expect(html).toMatch(/services-carousel__arrow" aria-hidden="true"/u);
    expect(html).toContain(`href="${routes.serviceInCity('moscow', 'tehpomosch', 'prikurit-avto')}"`);
    /* У «подвоза бензина» страницы услуги в городе нет — ведём на ветку города */
    expect(html).toContain(`href="${routes.cityServicesGroup(DEFAULT_CITY_SLUG, 'toplivo')}"`);
  });

  it('цена выводится только когда она есть в CMS', async () => {
    const html = await render(ServicesSection, sections());

    expect(html).not.toContain('services-carousel__price');
  });

  it('у ленты есть кнопки движения и счётчик, кнопка своего состояния недоступна', async () => {
    const html = await render(ServicesSection, sections());

    expect(html).toContain('role="group"');
    expect(html).toMatch(/aria-label="Запустить движение"[^>]*disabled/u);
    expect(html).toContain('aria-label="Остановить движение"');
    expect(html).toMatch(/disabled=""[^>]*aria-label="Остановить движение"|aria-label="Остановить движение"[^>]*>/u);
    /* В первой строке две услуги: счётчик показывает их число, а не выдуманное */
    expect(html).toContain('/02');
  });

  it('заголовок двухтонный и один, моно-абзац — из subtitle CMS', async () => {
    const html = await render(ServicesSection, sections());

    expect(html).toMatch(/service-heading__head[^>]*>Услуги:/u);
    expect(html).toMatch(/service-heading__tail[^>]*>техпомощь и топливо/u);
    expect(html).toContain('Восемь видов техпомощи и доставка бензина или дизеля');
    expect(html.match(/<h2[\s>]/gu)?.length).toBe(1);
  });

  it('без услуг блок в разметку не попадает', async () => {
    const html = await render(ServicesSection, {
      section: sectionEntry('services', 'services', 'Услуги: техпомощь и топливо'),
      content: emptySiteContent(),
    });

    expect(textOf(html)).toBe('');
    expect(html).not.toContain('services-carousel');
  });

  it('услуга вне items секции в ленту не попадает', async () => {
    const html = await render(ServicesSection, {
      section: sectionEntry('services', 'services', 'Услуги: техпомощь и топливо', { items: 'otogrev-avto' }),
      content: servicesContent(),
    });

    expect(html).toContain('Отогрев');
    expect(html).not.toContain('Прикурить');
  });
});

describe('уменьшение движения и токены', () => {
  it('prefers-reduced-motion выключает автопрокрутку и кнопки ленты', () => {
    const css = readFileSync(`${COMPONENTS_DIR}ServicesCarousels.css`, 'utf8');
    const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));

    expect(block).toContain('animation: none');
    expect(block).toContain('.services-carousel__controls');
    expect(block).toContain('overflow-x: auto');
  });

  it('в файлах группы нет литералов цветов, радиусов и шрифтов', () => {
    for (const file of SECTION_FILES) {
      const source = readFileSync(`${COMPONENTS_DIR}${file}`, 'utf8');

      expect(source, `${file}: цвет только из токена`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(source, `${file}: без rgb/rgba литералов`).not.toMatch(/\brgba?\(/u);
      expect(source, `${file}: шрифт только из токена`).not.toMatch(/font-family:\s*['"]/u);
      expect(source, `${file}: радиус только из токена`).not.toMatch(/border-radius:\s*\d/u);
    }
  });

  it('приглушённая строка заголовка набрана токеном --color-muted', () => {
    const source = readFileSync(`${COMPONENTS_DIR}ServiceHeading.astro`, 'utf8');

    expect(source).toMatch(/\.service-heading__head\s*\{\s*color:\s*var\(--color-muted\)/u);
  });
});
