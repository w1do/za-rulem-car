import { afterEach, describe, expect, it, vi } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import CtaSection from '../src/components/home/CtaSection.astro';
import HeroSection from '../src/components/home/HeroSection.astro';
import Footer from '../src/components/layout/Footer.astro';
import Header from '../src/components/layout/Header.astro';
import MobileMenu from '../src/components/layout/MobileMenu.astro';
import type { HomeSectionEntry } from '../src/lib/cms/collections';
import { BOT_CTA_LABEL, BOT_URL_FALLBACK, botHandle, botHref } from '../src/lib/bot';
import { emptySiteContent } from '../src/lib/cms/content';
import { makeEntry } from './fixtures/cms';

/**
 * Бот заявок @help_zarulem_bot на видных местах: шапка, мобильное меню, hero и
 * футер. Тест держит контракт — ссылка внешняя (`target="_blank"` и
 * `rel="noopener noreferrer"`), адрес берётся из `BOT_URL`, а без неё или с
 * мусором вместо адреса ведёт на бота по умолчанию, то есть бот есть всегда.
 */
const BOT_URL = 'https://t.me/help_zarulem_bot';

const ACCOUNT = { href: '/cabinet', label: 'Войти' } as const;

async function render(
  Component: Parameters<AstroContainer['renderToString']>[0],
  options: Parameters<AstroContainer['renderToString']>[1] = {},
): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(Component, options);
}

/** Открывающий тег ссылки с нужным классом: атрибуты проверяем без привязки к порядку. */
function anchor(html: string, className: string): string {
  const match = new RegExp(`<a[^>]*class="[^"]*${className}[^"]*"[^>]*>`, 'u').exec(html);
  expect(match, `ссылка .${className}`).not.toBeNull();
  return match?.[0] ?? '';
}

function renderHeader(props: Record<string, unknown> = {}): Promise<string> {
  return render(Header, {
    props: {
      siteName: 'За рулём',
      groups: [],
      cities: [],
      account: ACCOUNT,
      ...props,
    },
    request: new Request('https://za-rulem.org/'),
  });
}

function renderFooter(): Promise<string> {
  return render(Footer, {
    props: { siteName: 'За рулём', groups: [], account: ACCOUNT },
  });
}

function renderHero(): Promise<string> {
  return render(HeroSection, {
    props: { section: null, content: emptySiteContent() },
  });
}

function renderMobileMenu(): Promise<string> {
  return render(MobileMenu, { props: { groups: [] } });
}

const CTA_SECTION: HomeSectionEntry = makeEntry(
  'home-sections',
  'cta',
  { kind: 'cta', sort: 90, is_published: true },
  'Нужна помощь на дороге?',
);

function renderCta(): Promise<string> {
  return render(CtaSection, { props: { section: CTA_SECTION, content: emptySiteContent() } });
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('botHref и botHandle', () => {
  it('без BOT_URL ссылка ведёт на бота по умолчанию', () => {
    vi.stubEnv('BOT_URL', '');

    expect(BOT_URL_FALLBACK).toBe(BOT_URL);
    expect(botHref()).toBe(BOT_URL);
    expect(botHandle()).toBe('@help_zarulem_bot');
  });

  it('мусор вместо адреса не ломает ссылку: тоже фолбэк', () => {
    for (const broken of ['t.me/help_zarulem_bot', 'help_zarulem_bot', 'javascript:alert(1)']) {
      vi.stubEnv('BOT_URL', broken);

      expect(botHref(), broken).toBe(BOT_URL);
    }
  });

  it('заданный BOT_URL переопределяет адрес по умолчанию', () => {
    vi.stubEnv('BOT_URL', 'https://t.me/other_zarulem_bot');

    expect(botHref()).toBe('https://t.me/other_zarulem_bot');
    expect(botHandle()).toBe('@other_zarulem_bot');
  });

  it('чужой хост в BOT_URL не выдаётся за имя бота', () => {
    vi.stubEnv('BOT_URL', 'https://example.com/help');

    expect(botHref()).toBe('https://example.com/help');
    expect(botHandle()).toBeNull();
  });
});

describe('точки входа: бот в шапке', () => {
  it('ссылка на бота внешняя, с подписью и новой вкладкой', async () => {
    vi.stubEnv('BOT_URL', '');

    const html = await renderHeader();
    const bot = anchor(html, 'site-header__bot');

    expect(bot).toContain(`href="${BOT_URL}"`);
    expect(bot).toContain('target="_blank"');
    expect(bot).toContain('rel="noopener noreferrer"');
    expect(html).toContain(BOT_CTA_LABEL);
    expect(html).toContain('— откроется в новой вкладке');
  });

  it('таблетка заявки остаётся на месте', async () => {
    vi.stubEnv('BOT_URL', '');

    const html = await renderHeader();

    expect(anchor(html, 'site-header__cta')).toContain('href="/contacts"');
    expect(html).toContain('Оставить заявку');
  });

  it('BOT_URL из окружения подменяет адрес бота в шапке', async () => {
    vi.stubEnv('BOT_URL', 'https://t.me/other_zarulem_bot');

    const html = await renderHeader();

    expect(anchor(html, 'site-header__bot')).toContain('href="https://t.me/other_zarulem_bot"');
  });
});

describe('точки входа: мобильное меню', () => {
  it('в панели «Меню» есть ссылка на бота', async () => {
    vi.stubEnv('BOT_URL', '');

    const html = await renderMobileMenu();
    const bot = anchor(html, 'mobile-menu__bot');

    expect(bot).toContain(`href="${BOT_URL}"`);
    expect(bot).toContain('target="_blank"');
    expect(bot).toContain('rel="noopener noreferrer"');
    expect(html).toContain(BOT_CTA_LABEL);
  });
});

describe('точки входа: hero', () => {
  it('вторая, спокойная ссылка на бота рядом с таблеткой услуги', async () => {
    vi.stubEnv('BOT_URL', '');

    const html = await renderHero();
    const bot = anchor(html, 'hero__bot');

    expect(bot).toContain(`href="${BOT_URL}"`);
    expect(bot).toContain('target="_blank"');
    expect(bot).toContain('rel="noopener noreferrer"');
    expect(html).toContain('Выбрать услугу');
    expect(html).toContain(BOT_CTA_LABEL);
  });
});

describe('точки входа: футер', () => {
  it('бот виден строкой с именем, соцсети на месте', async () => {
    vi.stubEnv('BOT_URL', '');

    const html = await renderFooter();
    const bot = anchor(html, 'site-footer__bot');

    expect(bot).toContain(`href="${BOT_URL}"`);
    expect(bot).toContain('target="_blank"');
    expect(bot).toContain('rel="noopener noreferrer"');
    expect(html).toContain(BOT_CTA_LABEL);
    expect(html).toContain('@help_zarulem_bot');
    expect(html).toContain('https://t.me/zarulem72');
    expect(html).toContain('https://vk.ru/za_rulem72');
  });
});

describe('точки входа: полоса заявки', () => {
  it('кнопка ведёт через тот же botHref, что и остальные точки входа', async () => {
    vi.stubEnv('BOT_URL', '');

    const html = await renderCta();
    const action = anchor(html, 'cta__action');

    expect(action).toContain(`href="${BOT_URL}"`);
    expect(botHref()).toBe(BOT_URL);
    expect(action).toContain('target="_blank"');
    expect(action).toContain('rel="noopener noreferrer"');
  });

  it('мусор вместо BOT_URL тоже ведёт на бота по умолчанию', async () => {
    for (const broken of ['', 't.me/help_zarulem_bot', 'javascript:alert(1)']) {
      vi.stubEnv('BOT_URL', broken);

      const action = anchor(await renderCta(), 'cta__action');

      expect(action, broken).toContain(`href="${BOT_URL_FALLBACK}"`);
      expect(action).not.toContain('href="/request"');
      expect(action).toContain('target="_blank"');
      expect(action).toContain('rel="noopener noreferrer"');
    }
  });

  it('заданный BOT_URL переопределяет адрес и в полосе заявки', async () => {
    vi.stubEnv('BOT_URL', 'https://t.me/other_zarulem_bot');

    const action = anchor(await renderCta(), 'cta__action');

    expect(action).toContain('href="https://t.me/other_zarulem_bot"');
    expect(action).toContain('target="_blank"');
  });
});
