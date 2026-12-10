import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Prose from '../src/components/pages/Prose.astro';

/**
 * Типографика текста: широкая мера статьи с вылетами включается модификатором
 * `.prose--post`, текстовые страницы остаются в читаемой колонке 74ch без
 * вылетов и без лид-абзаца. Стили цитаты-карточки, списков, mark, code,
 * figure и таблицы общие для обоих режимов.
 */
function source(relative: string): string {
  return readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');
}

/** Тело CSS-правила по селектору: `{ ... }` без вложенных скобок. */
function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';
}

const prose = source('../src/components/pages/Prose.astro');
const postBody = source('../src/components/pages/PostBody.astro');
const postPage = source('../src/components/pages/BlogPostPage.astro');
const trassyPage = source('../src/pages/blog/trassy/[road].astro');
const globalCss = source('../src/styles/global.css');

async function renderProse(props: Record<string, unknown>): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(Prose, { props: { html: '<p>Текст статьи</p>', ...props } });
}

describe('узкий режим: текстовая страница', () => {
  it('колонка остаётся читаемой мерой 74ch', () => {
    const base = rule(prose, '.prose');
    expect(base).toContain('max-inline-size: 74ch');
    expect(base).not.toContain('--measure-post');
  });

  it('колонка текста прижата к левому краю контейнера, а не центрируется', () => {
    const base = rule(prose, '.prose');
    // Регресс-защита: `margin-inline: auto` сдвигал текст к середине экрана
    expect(base).not.toMatch(/margin-inline:\s*auto/);
    expect(base).toMatch(/margin-inline:\s*0\s+auto/);
  });

  it('широкой меры и вылетов в базовом режиме нет', () => {
    const base = rule(prose, '.prose');
    expect(base).not.toContain('--measure-post');
    expect(prose).not.toMatch(/^\s*\.prose :global\(\.prose-bleed\)/m);
  });

  it('лид включается только у статьи', () => {
    expect(prose).toMatch(/\.prose--post\.prose--lead-first\s*>\s*:global\(p:first-of-type\)/);
  });

  it('без пропса страница рендерится узкой и без лида', async () => {
    const html = await renderProse({ leadFirst: true });
    expect(html).toContain('prose--text');
    expect(html).not.toContain('prose--post');
    expect(html).not.toContain('prose--lead-first');
  });
});

describe('широкий режим статьи', () => {
  it('колонка статьи равна ширине обложки — один токен на страницу', () => {
    const wide = rule(prose, '.prose--post');
    expect(wide).toContain('max-inline-size: var(--measure-post)');
    expect(wide).toContain('--prose-font-size');
    expect(wide).toContain('--prose-line-height');
  });

  it('колонка статьи остаётся по центру обложки и шапки поста', () => {
    const wide = rule(prose, '.prose--post');
    expect(wide).toContain('margin-inline: auto');
  });

  it('шире колонки в статье ничего не выезжает: вылетов и отдельных мер нет', () => {
    expect(prose).not.toContain('--prose-bleed-width');
    expect(prose).not.toContain('--measure-post-bleed');
    expect(prose).not.toContain('calc((100% - ');
    // Цитата-карточка и таблица занимают колонку целиком, а не меру 880 узкой колонки
    expect(prose).not.toMatch(/blockquote\.prose-quote\)\s*\{[^}]*max-inline-size:/);
  });

  it('на мобиле статья занимает контейнер и не вылезает за экран', () => {
    expect(prose).toContain('@media (max-width: 768px)');
    expect(prose).toMatch(/@media \(max-width: 768px\)\s*\{[^}]*\.prose :global\(\.prose-table\)\s*\{/);
    expect(prose).not.toContain('100vw');
  });

  it('пропс width="post" включает широкую колонку и лид', async () => {
    const html = await renderProse({ width: 'post', leadFirst: true });
    expect(html).toContain('prose--post');
    expect(html).toContain('prose--lead-first');
  });

  it('статья блога и страница трассы рендерят Prose в широком режиме', () => {
    expect(postBody.match(/width="post"/g)?.length).toBe(3);
    expect(trassyPage).toContain('width="post"');
  });
});

describe('колонка статьи: у текста и обложки одна граница', () => {
  it('ширина колонки объявлена одним токеном, узкой меры 880 больше нет', () => {
    expect(globalCss).toContain('--measure-post: 1180px;');
    expect(globalCss).not.toContain('--measure-post-text');
    expect(globalCss).not.toContain('--measure-post-bleed');
  });

  it('обложка, шапка, тело и заголовки блоков берут тот токен и центрируются', () => {
    expect(postBody).toContain('inline-size: min(100%, var(--measure-post))');
    expect(postBody).toMatch(/\.post-cover,\s*\n\s*\.post-banner\s*\{[^}]*margin-inline: auto/);
    expect(rule(postBody, '.post-block h2')).toContain('max-inline-size: var(--measure-post)');
    expect(rule(postPage, '.post-head')).toContain('max-inline-size: var(--measure-post)');
    expect(rule(prose, '.prose--post')).toContain('max-inline-size: var(--measure-post)');
  });

  it('текст статьи выровнен по левому краю, а не по центру', () => {
    const wide = rule(prose, '.prose--post');
    expect(wide).not.toContain('text-align');
    expect(rule(postPage, '.post-head')).not.toContain('text-align');
  });
});

describe('общие элементы текста', () => {
  it('иллюстрация — карточка с подписью моно', () => {
    expect(prose).toContain('prose-figure');
    expect(prose).toContain('var(--card-radius)');
    expect(prose).toContain('var(--card-shadow)');
    expect(prose).toContain('var(--font-mono)');
  });

  it('цитата — карточка на мятном градиенте без левой линейки', () => {
    expect(prose).toContain('var(--gradient-mint)');
    expect(prose).toContain('var(--prose-quote-size)');
    expect(globalCss).toContain('--prose-quote-size: clamp(20px, 2vw, 26px)');
    expect(prose).not.toContain('max-inline-size: 58ch');
    expect(prose).not.toContain('border-inline-start: 3px');
  });

  it('маркер подсветки и мятный акцент описаны в стилях', () => {
    expect(prose).toContain('prose-mark');
    expect(prose).toContain('--color-mint-soft');
    expect(prose).toContain('prose-accent');
  });

  it('таблица получает карточку-обёртку с зеброй и честной прокруткой на мобиле', () => {
    expect(prose).toContain('.prose-table');
    expect(prose).toContain('tbody tr:nth-child(even)');
    expect(prose).toContain('min-inline-size: 560px');
    expect(prose).toContain('mask-image');
  });
});

describe('обложка, баннер и блоки поста', () => {
  it('обложка занимает колонку поста и грузится как LCP', () => {
    expect(postBody).toContain('inline-size: min(100%, var(--measure-post))');
    expect(postBody).toContain('loading="eager"');
    expect(postBody).toContain('fetchpriority="high"');
    expect(postBody).toContain('decoding="async"');
    expect(postBody).toContain('width={coverWidth}');
    expect(postBody).toContain('height={coverHeight}');
  });

  it('баннер из CMS выводится полосой под шапкой', () => {
    expect(postBody).toContain('post.banner');
    expect(postBody).toContain('post-banner');
    expect(postBody).toContain('post.banner.alt');
    expect(postBody).toContain('aspect-ratio: 16 / 5');
    expect(postBody).toContain('max-block-size: 240px');
    expect(postBody).toContain('max-block-size: 160px');
    expect(postBody).toContain('object-fit: cover');
    expect(postBody).toContain('object-position: center');
  });

  it('блоки поста — секции с заголовком в колонке текста', () => {
    expect(postBody).toContain('class="post-block"');
    expect(postBody).toMatch(/\.post-block h2\s*\{[^}]*max-inline-size: var\(--measure-post\)/);
  });
});

describe('шапка поста', () => {
  it('шапка выровнена по колонке текста', () => {
    expect(postPage).toContain('class="post-head"');
    expect(postPage).toMatch(/\.post-head\s*\{[^}]*max-inline-size: var\(--measure-post\)/);
    expect(postPage).toMatch(/\.post-head\s*\{[^}]*margin-inline: auto/);
  });

  it('h1 и лид идут во всю колонку, без собственных мер', () => {
    expect(postPage).toMatch(/\.post-head__title\s*\{[^}]*\}/);
    expect(postPage).not.toContain('max-inline-size: 24ch');
    expect(rule(postPage, '.post-head__title')).not.toContain('max-inline-size');
    expect(rule(postPage, '.post-head__lead')).not.toContain('max-inline-size');
  });

  it('рубрика — пилюля, заголовок и лид под неё', () => {
    expect(postPage).toContain('post-head__pill');
    expect(postPage).toContain('--radius-pill');
    expect(postPage).toContain('post-head__title');
    expect(postPage).toContain('post-head__lead');
  });

  it('мета-строка считает время чтения по тексту поста', () => {
    expect(postPage).toContain('readingTime');
    expect(postPage).toContain('formatReadingTime');
    expect(postPage).toContain('post-head__meta');
    expect(postPage).toContain('<time');
  });

  it('разделители мета-строки — CSS, а не литералы в разметке', () => {
    expect(postPage).toContain('post-head__item');
    expect(postPage).toContain('.post-head__item + .post-head__item::before');
    expect(postPage).not.toContain('post-head__sep');
    expect(postPage).not.toContain('>·<');
  });
});
