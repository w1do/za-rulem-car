import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import reactRenderer from '@astrojs/react/server.js';
import Header from '../src/components/layout/Header.astro';
import HeroSection from '../src/components/home/HeroSection.astro';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import type { HomeSectionEntry } from '../src/lib/cms/collections';
import { makeCity, makeEntry } from './fixtures/cms';

/**
 * Шапка и первый экран редизайна: один `h1` из CMS, приоритетная иллюстрация
 * без гидрации, плавающие карточки и шапка без выдуманного телефона.
 */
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
  it('один h1 с заголовком из CMS, надзаголовок и моно-абзац', async () => {
    const html = await render(HeroSection, { props: { section: HERO, content: content() } });

    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).toContain('Помощь на дороге и топливо с доставкой');
    expect(html).toContain('hero__eyebrow');
    expect(html).toContain('Помощь на дороге');
    expect(html).toContain('Техпомощь и подвоз бензина или дизеля');
    // Декор стрелки не попадает в дерево доступности
    expect(html).toMatch(/<span class="hero__arrow" aria-hidden="true"/);
  });

  it('иллюстрация приоритетная, паттерн фона — декоративный и ленивый', async () => {
    const html = await render(HeroSection, { props: { section: HERO, content: content() } });

    expect(html).toContain('media-mask--rounded');
    expect(html).toContain('src="/media/ill-map-navigation.svg"');
    expect(html).toMatch(/loading="eager"[^>]*fetchpriority="high"/);

    const pattern = /<img class="hero__pattern[^"]*"[^>]*>/.exec(html);
    expect(pattern).not.toBeNull();
    expect(pattern?.[0]).toContain('loading="lazy"');
    expect(pattern?.[0]).toContain('alt=""');
    expect(pattern?.[0]).toContain('aria-hidden="true"');
    // Фон первого экрана — CSS-градиент без файла
    expect(html).toContain('decor-bg--hero-gradient');
  });

  it('синяя карточка: слоган из CMS и кнопка-стрелка на услуги города', async () => {
    const html = await render(HeroSection, {
      props: { section: HERO, content: content({ cities: cities() }) },
    });

    expect(html).toContain('floating-card--accent');
    expect(html).toContain('floating-card--bottom-start');
    expect(html).toContain('Заявка занимает пару минут');
    expect(html).toContain('button--arrow');
    expect(html).toContain('href="/ekaterinburg/services"');
    expect(html).toContain('Выбрать услугу');
  });

  it('белая карточка показывает число городов из CMS', async () => {
    const html = await render(HeroSection, {
      props: { section: HERO, content: content({ cities: cities() }) },
    });

    expect(html).toContain('floating-card--surface');
    expect(html).toContain('floating-card--bottom-end');
    expect(html).toContain('Городов в справочнике');
    expect(html).toContain('>2<');
  });

  it('без городов остаются герой и кнопка, карточка числа и лента скрыты', async () => {
    const html = await render(HeroSection, { props: { section: HERO, content: content() } });

    expect(html).not.toContain('floating-card--surface');
    expect(html).not.toContain('hero__cities');
    expect(html).toContain('Выбрать услугу');
  });

  it('без секции CMS показывает шаблонный заголовок без выдуманного слогана', async () => {
    const html = await render(HeroSection, { props: { section: null, content: content() } });

    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).toContain('Помощь на дороге и доставка топлива');
    expect(html).toContain('Справочник по городам');
    expect(html).toContain('floating-card--accent');
    expect(html).not.toContain('hero__slogan');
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
