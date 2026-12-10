import { afterEach, describe, expect, it, vi } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import CtaSection from '../src/components/home/CtaSection.astro';
import FooterCtaSection from '../src/components/home/FooterCtaSection.astro';
import HowItWorks from '../src/components/home/HowItWorks.astro';
import Footer from '../src/components/layout/Footer.astro';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import type { HomeSectionEntry } from '../src/lib/cms/collections';
import type { MenuGroup } from '../src/lib/navigation';
import { makeCity, makeEntry } from './fixtures/cms';

/**
 * Группа 7 редизайна: секция процесса, полоса с заявкой и футер. Тест держит
 * обещания разметки — декор вне дерева доступности и вне заголовков, шаги и
 * ссылки из CMS на месте, кнопка заявки ведёт на бота через `botHref()`
 * (`BOT_URL` переопределяет адрес, без неё — бот по умолчанию), формы телефона
 * в полосе нет, а выдуманных контактов в футере нет.
 */
async function render(
  Component: Parameters<AstroContainer['renderToString']>[0],
  options: Parameters<AstroContainer['renderToString']>[1] = {},
): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(Component, options);
}

function section(
  kind: NonNullable<HomeSectionEntry['values']['kind']>,
  extra: Partial<HomeSectionEntry['values']> = {},
): HomeSectionEntry {
  const values: HomeSectionEntry['values'] = { kind, sort: 10, is_published: true, ...extra };
  return makeEntry('home-sections', 'how-it-works', values, 'Как заказать помощь');
}

function content(overrides: Partial<SiteContent> = {}): SiteContent {
  return { ...emptySiteContent(), ...overrides };
}

const MENU_GROUPS: readonly MenuGroup[] = [
  {
    title: 'Услуги',
    links: [
      { href: '/moscow/services/tehpomosch', label: 'Техпомощь' },
      { href: '/ceny-na-benzin', label: 'Цены на бензин' },
    ],
    more: null,
  },
  {
    title: 'Города',
    links: [{ href: '/moscow', label: 'Москва' }],
    more: { href: '/goroda', label: 'Все города' },
  },
  {
    title: 'Полезное',
    links: [{ href: '/voprosy', label: 'Вопросы и ответы' }],
    more: null,
  },
];

describe('«Как это работает»', () => {
  it('заголовок из CMS, строки двухтонного вида, шаги из тела записи', async () => {
    const html = await render(HowItWorks, {
      props: {
        section: section('how_it_works', {
          body: '1. Выберите услугу.\n2. Укажите город и место.\n3. Оставьте заявку.',
        }),
        content: content(),
      },
    });

    expect(html).toMatch(/<h2[^>]*id="how-title"/);
    expect(html).not.toMatch(/<h1[\s>]/);
    expect(html).toContain('Как');
    expect(html).toContain('заказать');
    expect(html).toContain('помощь');

    const lines = html.match(/class="how__line[^"]*"/g) ?? [];
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain('how__line--dim');
    expect(lines[1]).not.toContain('how__line--dim');

    const steps = html.match(/class="how__step"/g) ?? [];
    expect(steps).toHaveLength(3);
    expect(html).toContain('Выберите услугу.');
    expect(html).toContain('Оставьте заявку.');
  });

  it('видимый текст заголовка — заголовок CMS целиком, три строки не склеиваются', async () => {
    const html = await render(HowItWorks, {
      props: { section: section('how_it_works'), content: content() },
    });
    // Теги вырезаем без подстановки пробела: склейка строк видна, а не маскируется.
    const heading = /<h2[^>]*>([\s\S]*?)<\/h2>/u.exec(html)?.[1] ?? '';
    const text = heading.replace(/<[^>]*>/gu, '').replace(/\s+/gu, ' ').trim();

    expect(text).toBe('Как заказать помощь');
  });

  it('сетка кругов декоративная и без заголовков', async () => {
    const html = await render(HowItWorks, {
      props: { section: section('how_it_works', { body: '1. Выберите услугу.' }), content: content() },
    });

    const circles = /<div class="how__circles"[^>]*aria-hidden="true"[^>]*>([\s\S]*?)<\/div>\s*<ol/.exec(html);
    expect(circles).not.toBeNull();
    expect((circles?.[1] ?? '').match(/how__circle--/g)).toHaveLength(9);
    expect((circles?.[1] ?? '').replace(/<[^>]*>/g, '').trim()).toBe('');
  });
});

describe('Полоса с заявкой', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('полоса с одним заголовком, надзаголовком и роботом-ассистентом', async () => {
    const html = await render(CtaSection, {
      props: {
        section: section('cta', { subtitle: 'Оставьте заявку: город, место и что случилось.' }),
        content: content({ cities: [makeCity('moscow', 'Москва', 13_010_112)] }),
      },
    });

    expect(html).toContain('cta__band');
    expect(html).toContain('cta__badge');
    expect(html).not.toContain('giant-word');
    expect(html).not.toContain('ЗА РУЛЁМ');
    expect(html).toMatch(/<h2[^>]*id="cta-title"/);
    expect(html).not.toMatch(/<h1[\s>]/);
    expect(html).toContain('Оставьте заявку: город, место и что случилось.');

    const visual = /<div class="[^"]*cta__visual[^"]*"[^>]*aria-hidden="true"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/.exec(html);
    expect(visual).not.toBeNull();
    expect(visual?.[1] ?? '').toContain('/media/ill-robot.svg');
  });

  it('кнопка заявки ведёт на бота из BOT_URL в новой вкладке', async () => {
    vi.stubEnv('BOT_URL', 'https://t.me/zarulem_help');

    const html = await render(CtaSection, {
      props: { section: section('cta'), content: content() },
    });

    const action = /<a[^>]*class="[^"]*cta__action[^"]*"[^>]*>([\s\S]*?)<\/a>/.exec(html);
    expect(action).not.toBeNull();
    expect(action?.[0] ?? '').toContain('href="https://t.me/zarulem_help"');
    expect(action?.[0] ?? '').toContain('target="_blank"');
    expect(action?.[0] ?? '').toContain('rel="noopener noreferrer"');
    expect(action?.[1] ?? '').toContain('Оставить заявку');
  });

  it('без рабочего BOT_URL кнопка ведёт на бота по умолчанию', async () => {
    // Мусор вместо адреса: значение не пустое, поэтому подменяет и `.env`, и окружение.
    vi.stubEnv('BOT_URL', 't.me/zarulem_help');

    const html = await render(CtaSection, {
      props: { section: section('cta'), content: content() },
    });

    const action = /<a[^>]*class="[^"]*cta__action[^"]*"[^>]*>/.exec(html);
    expect(action).not.toBeNull();
    expect(action?.[0] ?? '').toContain('href="https://t.me/help_zarulem_bot"');
    expect(action?.[0] ?? '').toContain('target="_blank"');
    expect(action?.[0] ?? '').toContain('rel="noopener noreferrer"');
  });

  it('формы телефона в полосе больше нет', async () => {
    const html = await render(CtaSection, {
      props: { section: section('cta'), content: content() },
    });

    expect(html).not.toContain('<form');
    expect(html).not.toContain('data-lead-form');
    expect(html).not.toContain('data-lead-status');
    expect(html).not.toContain('name="phone"');
    expect(html).not.toContain('name="company"');
  });
});

describe('Секция разделов перед футером', () => {
  it('все ссылки на месте, заголовок секции из CMS', async () => {
    const html = await render(FooterCtaSection, {
      props: {
        section: section('footer_cta', { subtitle: 'Услуги, города и полезные разделы.' }),
        content: content({ cities: [makeCity('moscow', 'Москва', 13_010_112)] }),
      },
    });

    expect(html).toMatch(/<h2[^>]*id="hubs-title"/);
    expect(html).not.toMatch(/<h1[\s>]/);
    expect(html).not.toContain('giant-word');
    for (const href of ['/goroda', '/ceny-na-benzin', '/toplivnye-karty', '/voprosy', '/partners', '/blog']) {
      expect(html, href).toContain(`href="${href}"`);
    }
  });
});

describe('Футер', () => {
  const footer = async (): Promise<string> =>
    render(Footer, {
      props: {
        siteName: 'За рулём',
        groups: MENU_GROUPS,
        account: { href: '/login', label: 'Войти' },
      },
    });

  it('синий фон, белая линейка и навигация из групп меню', async () => {
    const html = await footer();

    expect(html).toContain('site-footer');
    expect(html).toContain('ruler--inverse');
    for (const group of MENU_GROUPS) {
      expect(html, group.title).toContain(group.title);
      for (const link of group.links) expect(html, link.href).toContain(`href="${link.href}"`);
    }
    expect(html).toContain('href="/goroda"');
    expect(html).toContain('href="/login"');
    expect(html).toContain('© ');
  });

  it('водяной знак декоративный и не занимает заголовок', async () => {
    const html = await footer();

    const mark = /<div class="site-footer__mark"[^>]*aria-hidden="true"[^>]*>([\s\S]*?)<\/div>/.exec(html);
    expect(mark).not.toBeNull();
    expect((mark?.[1] ?? '').replace(/<[^>]*>/g, '').trim()).toBe('');
  });

  it('соцсети — только существующие ссылки, почта не выдумана', async () => {
    const html = await footer();

    expect(html).toContain('https://t.me/zarulem72');
    expect(html).toContain('https://vk.ru/za_rulem72');
    expect(html).not.toContain('mailto:');
  });

  it('крупная ссылка ведёт на форму заявки', async () => {
    const html = await footer();

    expect(html).toMatch(/class="site-footer__request"[^>]*href="\/request"|href="\/request"[^>]*class="site-footer__request"/);
  });
});
