import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import reactRenderer from '@astrojs/react/server.js';
import Header from '../src/components/layout/Header.astro';
import HeroSection from '../src/components/home/HeroSection.astro';
import type { PartnerEntry } from '../src/lib/cms/collections';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import type { HomeSectionEntry } from '../src/lib/cms/collections';
import { makeCity, makeEntry } from './fixtures/cms';

/**
 * Первый экран редизайна: тёмная скруглённая панель с текстом слева и стопкой
 * карточек партнёров справа. Тест держит контракт: один `h1` из CMS двумя
 * строками с акцентным словом, таблетка-действие, карточки из коллекции
 * `partners` с монограммами, стрелки-кнопки, бегущая лента городов и
 * отсутствие старой hero-сцены.
 */
const COMPONENTS_DIR = fileURLToPath(new URL('../src/components/home/', import.meta.url));
const GLOBAL_CSS = fileURLToPath(new URL('../src/styles/global.css', import.meta.url));

function content(overrides: Partial<SiteContent> = {}): SiteContent {
  return { ...emptySiteContent(), ...overrides };
}

const HERO: HomeSectionEntry = makeEntry(
  'home-sections',
  'hero',
  {
    kind: 'hero',
    subtitle: 'Техпомощь и подвоз бензина или дизеля там, где стоит машина.',
    body: 'Заявка занимает пару минут: услуга, город и место, где стоит машина.',
    items: 'tehpomosch,toplivo',
    sort: 10,
    is_published: true,
  },
  'Помощь на дороге и топливо с доставкой',
);

function cities(): SiteContent['cities'] {
  return [makeCity('moscow', 'Москва', 13_010_112), makeCity('kazan', 'Казань', 1_308_660)];
}

/** Партнёр без логотипа (монограмма) и партнёр с картинкой из CMS. */
function partners(): readonly PartnerEntry[] {
  return [
    makeEntry(
      'partners',
      'severny-veter',
      {
        name: 'Северный ветер',
        description: 'Круглосуточная техпомощь на трассе',
        discount: '−15 %',
        cities: 'moscow, kazan',
        services: 'prikurit-avto',
      },
      'Северный ветер',
    ),
    makeEntry(
      'partners',
      'toplivnaya-karta',
      {
        name: 'Топливная карта',
        description: 'Скидка на заправках по всей стране',
        logo: { id: 7, url: '/media/test-partner-logo.svg' },
      },
      'Топливная карта',
    ),
  ];
}

function textOf(html: string): string {
  return html
    .replace(/<[^>]*>/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
}

async function render(
  Component: Parameters<AstroContainer['renderToString']>[0],
  options: Parameters<AstroContainer['renderToString']>[1] = {},
): Promise<string> {
  const container = await AstroContainer.create();
  // В шапке React-остров мобильного меню: серверный рендерер нужен и без гидрации
  container.addServerRenderer({ renderer: reactRenderer });
  return container.renderToString(Component, options);
}

describe('HeroSection', () => {
  it('один h1 из CMS: две строки и акцентное первое слово', async () => {
    const html = await render(HeroSection, {
      props: { section: HERO, content: content({ cities: cities(), partners: partners() }) },
    });

    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect((html.match(/hero__title-line/gu) ?? [])).toHaveLength(2);
    expect(html).toMatch(/<span class="hero__title-accent"[^>]*>Помощь<\/span>/u);

    const heading = /<h1[^>]*>([\s\S]*?)<\/h1>/u.exec(html)?.[1] ?? '';
    expect(textOf(heading)).toBe('Помощь на дороге и топливо с доставкой');
  });

  it('надзаголовок-пилюля, лид и таблетка на услуги города', async () => {
    const html = await render(HeroSection, {
      props: { section: HERO, content: content({ cities: cities(), partners: partners() }) },
    });

    expect(html).toContain('class="hero__eyebrow"');
    expect(html).toContain('Помощь на дороге');
    expect(html).toContain('Техпомощь и подвоз бензина или дизеля');
    expect(html).toContain('class="hero__cta"');
    expect(html).toContain('href="/ekaterinburg/services"');
    expect(html).toContain('Выбрать услугу');
    // Стрелка в круге — декор, доступное имя даёт текст таблетки
    expect(html).toMatch(/<span class="hero__cta-arrow" aria-hidden="true"/u);
  });

  it('старой hero-сцены не осталось', async () => {
    const html = await render(HeroSection, {
      props: { section: HERO, content: content({ cities: cities(), partners: partners() }) },
    });

    expect(html).not.toContain('media-mask');
    expect(html).not.toContain('floating-card');
    expect(html).not.toContain('hero__pattern');
    expect(html).not.toContain('decor-bg');
    expect(html).not.toContain('hero__slogan');
    expect(html).not.toContain('hero__stage');
  });

  it('карточки партнёров: имя, скидка, цитата, категория и ссылка', async () => {
    const html = await render(HeroSection, {
      props: { section: HERO, content: content({ cities: cities(), partners: partners() }) },
    });

    expect(html).toContain('data-hero-partners');
    expect((html.match(/data-hero-slide/gu) ?? [])).toHaveLength(2);
    expect(html).toContain('Северный ветер');
    expect(html).toContain('Круглосуточная техпомощь на трассе');
    expect(html).toContain('−15 %');
    expect(html).toContain('2 города');
    expect(html).toContain('href="/partners/severny-veter"');
    expect(html).toContain('href="/partners/toplivnaya-karta"');
    expect(html).toMatch(/<span class="hero-partners__name-text"[^>]*>Северный ветер<\/span>/u);
    // Без логотипа — монограмма из инициалов, с логотипом — картинка CMS
    expect(html).toContain('>СВ<');
    expect(html).toMatch(/<img class="hero-partners__logo" src="\/media\/test-partner-logo\.svg"/u);
    expect(html).toMatch(/data-hero-slide data-active="true"/u);
  });

  it('стрелки карусели — настоящие кнопки с подписями', async () => {
    const html = await render(HeroSection, {
      props: { section: HERO, content: content({ cities: cities(), partners: partners() }) },
    });

    expect((html.match(/<button type="button"/gu) ?? [])).toHaveLength(2);
    expect(html).toContain('aria-label="Предыдущий партнёр"');
    expect(html).toContain('aria-label="Следующий партнёр"');
    expect(html).toContain('aria-controls="hero-partners-track"');
    expect(html).toMatch(/<span class="hero-partners__nav-icon" aria-hidden="true"/u);
  });

  it('без партнёров правая колонка показывает иллюстрацию из реестра', async () => {
    const html = await render(HeroSection, {
      props: { section: HERO, content: content({ cities: cities() }) },
    });

    expect(html).toContain('hero-partners__empty');
    expect(html).toContain('src="/media/ill-map-navigation.svg"');
    expect(html).toMatch(/loading="eager"[^>]*fetchpriority="high"/u);
    expect(html).not.toContain('data-hero-slide');
    expect(html).not.toContain('hero-partners__nav-button');
    expect(html).not.toContain('hero__band-lead');
    expect(html).toContain('hero__cities');
    expect(html).toContain('hero__band--solo');
  });

  it('лента городов: 14 городов, дубль aria-hidden и нет ленты без городов', async () => {
    const many = Array.from({ length: 16 }, (_, index) =>
      makeCity(`gorod-${index}`, `Город ${index}`, 100_000 + index),
    );
    const html = await render(HeroSection, {
      props: { section: HERO, content: content({ cities: many, partners: partners() }) },
    });

    expect((html.match(/class="hero__city"/gu) ?? [])).toHaveLength(28);
    expect(html).toMatch(/<li class="hero__city" aria-hidden="true"/u);
    expect(html).toMatch(/<a href="\/gorod-0" tabindex="-1"/u);
    expect(html).toContain('aria-label="Города в справочнике"');
    expect(html).not.toContain('Город 15');

    const withoutCities = await render(HeroSection, {
      props: { section: HERO, content: content({ partners: partners() }) },
    });

    expect(withoutCities).not.toContain('hero__cities');
    expect(withoutCities).toContain('hero__band--solo');
  });

  it('без городов и партнёров нижней полосы нет', async () => {
    const html = await render(HeroSection, { props: { section: HERO, content: content() } });

    expect(html).not.toContain('hero__band');
    expect(html).not.toContain('hero__cities');
  });

  it('без секции CMS показывает шаблонный заголовок и лид', async () => {
    const html = await render(HeroSection, { props: { section: null, content: content() } });

    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    const heading = /<h1[^>]*>([\s\S]*?)<\/h1>/u.exec(html)?.[1] ?? '';
    expect(textOf(heading)).toBe('Помощь на дороге и доставка топлива');
    expect(html).toContain('Справочник по городам');
    expect(html).toContain('hero-partners__empty');
  });
});

describe('первый экран: движение и токены', () => {
  const heroSource = readFileSync(`${COMPONENTS_DIR}HeroSection.astro`, 'utf8');
  const carouselSource = readFileSync(`${COMPONENTS_DIR}HeroPartnersCarousel.astro`, 'utf8');

  it('карусель на CSS scroll-snap без сторонних библиотек', () => {
    expect(carouselSource).toContain('scroll-snap-type: x mandatory');
    expect(carouselSource).toContain('scroll-snap-align: center');
    expect(carouselSource).toContain('data-hero-prev');
    expect(carouselSource).toContain('data-hero-next');
  });

  it('имя партнёра не выходит за карточку: одна строка с многоточием', () => {
    expect(carouselSource).toContain('.hero-partners__name-text {');
    expect(carouselSource).toContain('text-overflow: ellipsis;');
    expect(carouselSource).toContain('white-space: nowrap;');
    expect(carouselSource).toMatch(/\.hero-partners__name\s*\{[\s\S]*?max-inline-size: 100%;/u);
    expect(carouselSource).toMatch(/\.hero-partners__head\s*\{[\s\S]*?min-inline-size: 0;/u);
    expect(carouselSource).toMatch(/\.hero-partners__name-text\s*\{[\s\S]*?min-inline-size: 0;/u);
  });

  it('лента городов: 60s и стоп при reduced-motion', () => {
    expect(heroSource).toMatch(/animation: hero-cities 60s linear infinite/u);

    const reduced = heroSource.slice(heroSource.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toContain('overflow-x: auto');
    expect(reduced).toContain('animation: none');
    expect(carouselSource).toContain('scroll-behavior: auto');
  });

  it('в компонентах первого экрана нет литералов цветов, шрифтов и радиусов', () => {
    for (const [file, source] of [
      ['HeroSection.astro', heroSource],
      ['HeroPartnersCarousel.astro', carouselSource],
    ] as const) {
      expect(source, `${file}: цвет только из токена`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(source, `${file}: без rgb/rgba литералов`).not.toMatch(/\brgba?\(/u);
      expect(source, `${file}: шрифт только из токена`).not.toMatch(/font-family:\s*['"]/u);
      expect(source, `${file}: радиус только из токена`).not.toMatch(/border-radius:\s*\d/u);
    }
  });

  it('токены тёмной панели объявлены в global.css', () => {
    const css = readFileSync(GLOBAL_CSS, 'utf8');

    expect(css).toContain('--color-panel-accent: #9dbcff;');
    expect(css).toContain('--color-panel-card:');
    expect(css).toContain('--radius-panel: 34px;');
    expect(css).toContain('--radius-panel-card: 22px;');
    expect(css).toContain('--pattern-dots-panel:');
    expect(css).toContain('--mask-dots-panel:');
    expect(css).toContain('--mask-dots-panel-compact:');
    expect(css).toContain('--shadow-panel-card:');
  });
});

describe('шапка', () => {
  const baseProps = {
    siteName: 'За рулём',
    groups: [],
    cities: [],
    account: { href: '/cabinet', label: 'Войти' },
  };

  async function renderHeader(props: Record<string, unknown>): Promise<string> {
    return render(Header, {
      props,
      request: new Request('https://za-rulem.org/blog/'),
    });
  }

  it('знак-«прицел», название, пункты меню и тёмная таблетка заявки', async () => {
    const html = await renderHeader(baseProps);

    expect(html).toContain('site-header__mark');
    expect(html).toContain('site-header__name');
    expect(html).toContain('За рулём');
    expect(html).toContain('site-header__link--active');
    expect(html).toContain('site-header__cta');
    expect(html).toContain('Оставить заявку');
    expect(html).not.toMatch(/<h1[\s>]/);
  });

  it('активная таблетка стоит только у текущего раздела', async () => {
    const html = await renderHeader(baseProps);

    const active = /<a class="[^"]*site-header__link--active[^"]*"[^>]*>([^<]*)<\/a>/g;
    const labels = [...html.matchAll(active)].map((match) => match[1]?.trim());
    expect(labels).toEqual(['Блог']);
  });

  it('без телефона моно-подписи «Звонок» нет и контакт не выдуман', async () => {
    const html = await renderHeader(baseProps);

    expect(html).not.toContain('site-header__phone');
    expect(html).not.toContain('tel:');
  });

  it('с телефоном из настроек показывает моно-подпись и tel-ссылку', async () => {
    const html = await renderHeader({ ...baseProps, phone: '+7 999 123-45-67' });

    expect(html).toContain('site-header__phone');
    expect(html).toContain('Звонок:');
    expect(html).toContain('href="tel:+79991234567"');
  });
});
