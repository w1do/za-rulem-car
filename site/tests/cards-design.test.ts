import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Card from '../src/components/ui/Card.astro';
import CardGrid from '../src/components/ui/CardGrid.astro';
import CardVisual from '../src/components/ui/CardVisual.astro';
import BlogCard from '../src/components/pages/BlogCard.astro';
import { blogCardItem } from '../src/lib/blog';
import { formatReadingTime } from '../src/lib/reading-time';
import type { BlogCardItem } from '../src/lib/blog';
import { makeCategory, makePost } from './fixtures/cms';

/**
 * Карточки сайта на общей пластике: объёмный тайл с малым радиусом (8–10 px),
 * тонким бордером и многослойной тенью, градиентная панель-мокап, bento-сетка.
 * Тест держит то, что не видно глазами: токены объявлены ровно теми именами,
 * декоративный мокап не попадает в дерево доступности и не рисует поддельный
 * текст, у карточки-ссылки наведение и фокус дают подъём, тень и акцентный
 * бордер, а подпись поста считает время чтения.
 */
const UI_DIR = fileURLToPath(new URL('../src/components/ui/', import.meta.url));
const PAGES_DIR = fileURLToPath(new URL('../src/components/pages/', import.meta.url));
const GLOBAL_CSS = fileURLToPath(new URL('../src/styles/global.css', import.meta.url));

async function render(
  Component: Parameters<AstroContainer['renderToString']>[0],
  options: Parameters<AstroContainer['renderToString']>[1] = {},
): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(Component, options);
}

function textOf(html: string): string {
  return html
    .replace(/<[^>]*>/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
}

/** Токены пластики карточек: имена и значения — контракт для всех секций. */
const CARD_TOKENS: Readonly<Record<string, string>> = {
  '--color-mint': '#2fbd85',
  '--color-mint-dark': '#0f7a52',
  '--color-mint-soft': '#e6faf1',
  '--color-mint-line': '#bfeeda',
  '--gradient-mint': 'linear-gradient(145deg, #e9fbf2 0%, #f7fefb 55%, #ffffff 100%)',
  '--gradient-azure': 'linear-gradient(145deg, #e8f0ff 0%, #f4f8ff 60%, #ffffff 100%)',
  '--card-radius': 'var(--radius-lg)',
  '--card-radius-feature': 'var(--radius-lg)',
  '--card-padding': 'var(--space-5)',
  '--card-gap': 'var(--space-4)',
  '--card-lift': '-3px',
  '--card-visual-radius': 'var(--radius-md)',
  '--measure-post': '1180px',
  '--prose-font-size': '1.125rem',
  '--prose-line-height': '1.75',
};

describe('токены карточек в global.css', () => {
  const css = readFileSync(GLOBAL_CSS, 'utf8');

  it('все имена и значения на месте', () => {
    for (const [name, value] of Object.entries(CARD_TOKENS)) {
      expect(css, name).toContain(`${name}: ${value};`);
    }
  });

  it('мятный акцент подключён отдельными токенами градиента и обводки', () => {
    expect(css).toContain('--gradient-glow-mint: radial-gradient(70% 80% at 75% 15%');
    expect(css).toContain('--gradient-glow-azure: radial-gradient(70% 80% at 25% 12%');
    expect(css).toContain('--card-border: color-mix(in srgb, var(--color-border) 55%, transparent)');
    expect(css).toContain('--card-mock-line: color-mix(in srgb, var(--color-text) 8%, transparent)');
    expect(css).toContain('--prose-quote-size: clamp(20px, 2vw, 26px)');
  });

  it('bento-классы живут в global.css, а не в scoped-стиле компонента', () => {
    expect(css).toContain('.card-grid {');
    expect(css).toContain('.card-grid__wide {');
    expect(css).toContain('.card-grid__tall {');
    expect(css).toContain('grid-column: span 2');
  });
});

describe('Card', () => {
  const source = readFileSync(`${UI_DIR}Card.astro`, 'utf8');

  it('по умолчанию — белый тайл без ссылки', async () => {
    const html = await render(Card, { slots: { default: '<p>тело</p>' } });

    expect(html).toContain('<article');
    expect(html).toContain('card--surface');
    expect(html).toContain('card--plain');
    expect(html).not.toContain('card--link');
    expect(html).toContain('<p>тело</p>');
  });

  it('href делает карточку ссылкой целиком', async () => {
    const html = await render(Card, {
      props: { href: '/goroda', layout: 'visual-top' },
      slots: { default: '<p>тело</p>' },
    });

    expect(html).toContain('<a');
    expect(html).toContain('href="/goroda"');
    expect(html).toContain('card--link');
    expect(html).toContain('card--visual-top');
  });

  it('тон и крупный размер — отдельными модификаторами', async () => {
    for (const tone of ['surface', 'tint', 'dark'] as const) {
      const html = await render(Card, { props: { tone, size: 'lg' }, slots: { default: 'тайл' } });

      expect(html, tone).toContain(`card--${tone}`);
      expect(html, tone).toContain('card--lg');
    }
  });

  it('визуал и подпись — отдельные слоты, заголовок из title', async () => {
    const html = await render(Card, {
      props: { title: 'Кейс' },
      slots: { default: '<p>тело</p>', visual: '<span class="mock">градиент</span>', meta: '<span>подпись</span>' },
    });

    expect(html).toContain('card__visual');
    expect(html).toContain('<span class="mock">градиент</span>');
    expect(html).toContain('card__meta');
    expect(html).toContain('<span>подпись</span>');
    expect(html).toMatch(/<h3 class="card__title"[^>]*>Кейс<\/h3>/u);
  });

  it('наведение и фокус дают подъём, тень и акцентный бордер', () => {
    expect(source).toContain('box-shadow: var(--card-shadow)');
    expect(source).toContain('var(--card-shadow-hover)');
    expect(source).toContain('translateY(var(--card-lift))');
    expect(source).toContain('border: 1px solid var(--card-border)');
    expect(source).toMatch(/\.card--link:hover,\s*\n\s*\.card--link:focus-visible\s*\{/u);
    expect(source).toContain('border-color: var(--card-border-hover)');
    expect(source).toContain('box-shadow: var(--card-shadow-focus)');
    expect(source).toContain('prefers-reduced-motion: reduce');
  });
});

describe('CardVisual', () => {
  const source = readFileSync(`${UI_DIR}CardVisual.astro`, 'utf8');
  const VARIANTS = ['rows', 'stat', 'chart', 'avatars', 'window', 'glyph'] as const;

  it('мокап целиком декоративный: без заголовков, текста и картинок', async () => {
    for (const variant of VARIANTS) {
      const html = await render(CardVisual, { props: { variant } });

      expect(html, variant).toContain('aria-hidden="true"');
      expect(html, variant).toContain(`card-visual--${variant}`);
      expect(html, variant).not.toMatch(/<h[1-6][\s>]/u);
      expect(html, variant).not.toContain('<img');
      // Внутри только пустые декоративные элементы: читаемого текста нет
      expect(textOf(html), variant).toBe('');
    }
  });

  it('тон подложки: мятный по умолчанию, голубой и тёмный — по запросу', async () => {
    for (const tone of ['mint', 'azure', 'dark'] as const) {
      const html = await render(CardVisual, { props: { variant: 'chart', tone } });

      expect(html, tone).toContain(`card-visual--${tone}`);
    }
  });

  it('панель не переполняется и не прокручивает страницу', () => {
    expect(source).toContain('overflow: hidden');
    expect(source).toContain('border-radius: var(--card-visual-radius)');
    expect(source).toContain('min-block-size:');
    expect(source).toContain('background: var(--gradient-mint)');
    expect(source).toContain('background: var(--gradient-glow-azure)');
  });

  it('линии и заливки — только из токенов', () => {
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(source).not.toMatch(/\brgba?\(/u);
    expect(source).toContain('var(--card-mock-line)');
  });
});

describe('CardGrid', () => {
  it('колонки считаются от минимальной ширины тайла', async () => {
    const html = await render(CardGrid, { slots: { default: '<article class="card">тайл</article>' } });

    expect(html).toContain('card-grid');
    expect(html).toContain('minmax(min(100%, 290px), 1fr)');
    expect(html).toContain('gap: var(--card-gap)');
  });

  it('минимальную ширину и зазор можно переопределить', async () => {
    const html = await render(CardGrid, {
      props: { min: 320, gap: 'var(--space-3)' },
      slots: { default: '<span>тайл</span>' },
    });

    expect(html).toContain('minmax(min(100%, 320px), 1fr)');
    expect(html).toContain('gap: var(--space-3)');
  });
});

describe('BlogCard', () => {
  const item: BlogCardItem = {
    href: '/blog/toplivo/kak-prikurit-avto',
    title: 'Как прикурить автомобиль зимой',
    note: 'Пошаговый разбор: кабель, порядок клемм и типичные ошибки при запуске двигателя на морозе.',
    date: '8 декабря 2026',
    cover: { url: '/media/covers/akb.jpg', alt: 'Аккумулятор под капотом', width: 1600, height: 900 },
    readingMinutes: 6,
    category: { name: 'Топливо', href: '/blog/toplivo' },
  };

  it('обложка на месте и без сдвига вёрстки', async () => {
    const html = await render(BlogCard, { props: { item } });

    expect(html).toContain('class="blog-card__cover"');
    expect(html).toContain('src="/media/covers/akb.jpg"');
    expect(html).toContain('alt="Аккумулятор под капотом"');
    expect(html).toContain('width="1600"');
    expect(html).toContain('height="900"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('decoding="async"');
  });

  it('пустая обложка даёт градиентную панель, а не пустую рамку', async () => {
    const html = await render(BlogCard, { props: { item: { ...item, cover: null } } });

    expect(html).not.toContain('blog-card__cover');
    expect(html).toContain('card-visual--chart');
    expect(html).toContain('card-visual--azure');
  });

  it('рубрика, заголовок-ссылка и подпись с датой и временем чтения', async () => {
    const html = await render(BlogCard, { props: { item } });

    expect(html).toContain('href="/blog/toplivo"');
    expect(html).toContain('Топливо');
    expect(html).toContain('href="/blog/toplivo/kak-prikurit-avto"');
    expect(html).toContain('Как прикурить автомобиль зимой');
    expect(html).toContain('8 декабря 2026');
    expect(html).toContain(formatReadingTime(item.readingMinutes ?? 0));
    expect(html).toMatch(/мин чтения/u);
  });

  it('время чтения считается по полному тексту поста, а не по описанию', () => {
    const body = 'Аккумулятор садится на морозе быстрее обычного. '.repeat(200);
    const post = makePost('kak-prikurit-avto', 'Как прикурить', {
      seo: {
        title: null,
        description: 'Короткое описание',
        canonical: null,
        robots: null,
        og_title: null,
        og_description: null,
        og_image: null,
      },
      body,
    });
    const card = blogCardItem(post, [makeCategory(20, 'toplivo', 'Топливо')]);

    expect(card.readingMinutes).not.toBeNull();
    expect(card.readingMinutes ?? 0).toBeGreaterThan(1);
    expect(formatReadingTime(card.readingMinutes ?? 0)).not.toBe('1 мин чтения');
  });

  it('пост без тела и блоков не показывает время чтения', async () => {
    const html = await render(BlogCard, { props: { item: { ...item, readingMinutes: null } } });

    expect(html).not.toContain('мин чтения');
    expect(html).toContain('8 декабря 2026');
  });

  it('ссылка заголовка растянута на всю карточку', () => {
    const source = readFileSync(`${PAGES_DIR}BlogCard.astro`, 'utf8');

    expect(source).toMatch(/\.blog-card__title a::after\s*\{[^}]*inset: 0/u);
    expect(source).toContain('-webkit-line-clamp: 2');
    expect(source).toContain('-webkit-line-clamp: 3');
  });
});
