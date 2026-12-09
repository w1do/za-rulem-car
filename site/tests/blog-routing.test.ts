import { describe, expect, it } from 'vitest';
import { resetCmsClient } from '../src/lib/cms';
import BlogSlugPage from '../src/pages/blog/[slug].astro';
import BlogCategoryPostPage from '../src/pages/blog/[category]/[slug].astro';
import { json, renderPage, routeFetch } from './helpers/api-page';
import type { PageFetch } from './helpers/api-page';

/**
 * Маршрутизация блога: `[slug].astro` — единственный обработчик `/blog/{x}`
 * (рубрика — листинг, пост — 301, остальное — 404), `[category]/[slug].astro`
 * отдаёт канонический адрес статьи. `Astro.redirect` в контейнере отдаёт пустой
 * HTML, поэтому переход проверяется по адресу из `resolveBlog*Target` и по
 * отсутствию разметки страницы.
 */

const CATEGORIES = {
  data: [
    { id: 20, name: 'Топливо', slug: 'toplivo', parent_id: null, is_index: true, full_path: null, url: null, seo: null },
    { id: 23, name: 'Трассы', slug: 'trassy', parent_id: null, is_index: true, full_path: null, url: null, seo: null },
  ],
};

const POST = {
  id: 1,
  title: 'Как прикурить автомобиль и не сжечь электронику',
  slug: 'kak-prikurit-avto',
  body: 'Порядок проводов и полярность.',
  locale: 'ru',
  status: 'published',
  scheduled_at: null,
  published_at: '2026-12-08T09:00:00+00:00',
  is_index: true,
  is_featured: false,
  primary_category_id: 20,
  path: null,
  url: null,
  blocks: [],
  categories: [],
  tags: [],
  seo: {
    title: null,
    description: 'Порядок проводов, полярность и ошибки.',
    canonical: null,
    robots: null,
    og_title: null,
    og_description: null,
    og_image: null,
  },
  cover: { id: 5, url: '/media/cover.png', alt: 'Схема прикуривания', width: 1200, height: 675 },
  banner: null,
};

const PLAIN_POST = { ...POST, id: 2, slug: 'bez-rubriki', title: 'Пост без рубрики', primary_category_id: null };

function cms(posts: Readonly<Record<string, unknown>>): PageFetch {
  return routeFetch({
    '/api/v1/content/categories': () => json(CATEGORIES),
    '/api/v1/content/posts': () => json({ data: [POST], meta: { per_page: 20, next_cursor: null, prev_cursor: null } }),
    ...Object.fromEntries(Object.entries(posts).map(([slug, post]) => [`/api/v1/content/posts/${slug}`, () => json({ data: post })])),
  });
}

function renderSlug(segment: string, fetch: PageFetch): Promise<string> {
  // Клиент CMS держит подменённый fetch с первого запроса — на каждый рендер свежий.
  resetCmsClient();
  return renderPage(BlogSlugPage, {
    url: `https://za-rulem.org/blog/${segment}`,
    params: { slug: segment },
    locals: { city: null },
    cmsBaseUrl: 'http://cms.test',
    fetch,
  });
}

function renderPost(category: string, segment: string, fetch: PageFetch): Promise<string> {
  resetCmsClient();
  return renderPage(BlogCategoryPostPage, {
    url: `https://za-rulem.org/blog/${category}/${segment}`,
    params: { category, slug: segment },
    locals: { city: null },
    cmsBaseUrl: 'http://cms.test',
    fetch,
  });
}

describe('/blog/{x}: рубрика отдаёт листинг', () => {
  it('показывает карточки постов рубрики со ссылкой на рубричный адрес', async () => {
    const html = await renderSlug('toplivo', cms({}));

    expect(html).toContain('href="/blog/toplivo/kak-prikurit-avto"');
    expect(html).toContain('class="blog-card__cover"');
    expect(html).toContain('rel="canonical" href="https://za-rulem.org/blog/toplivo"');
    expect(html).toContain('href="/blog/toplivo"');
  });

  it('хаб рубрики trassy не создаётся: неизвестный сегмент без поста — 404', async () => {
    await expect(renderSlug('trassy', cms({}))).rejects.toThrow(/404/);
  });

  it('неизвестный сегмент — 404', async () => {
    await expect(renderSlug('net-takogo', cms({}))).rejects.toThrow(/404/);
  });
});

describe('/blog/{x}: старый адрес статьи уходит 301', () => {
  it('пост с рубрикой не рендерится на плоском адресе', async () => {
    const html = await renderSlug('kak-prikurit-avto', cms({ 'kak-prikurit-avto': POST }));

    expect(html).not.toContain('post-cover');
    expect(html).not.toContain(POST.title);
  });

  it('пост без рубрики остаётся на /blog/{slug}', async () => {
    const html = await renderSlug('bez-rubriki', cms({ 'bez-rubriki': PLAIN_POST }));

    expect(html).toContain(PLAIN_POST.title);
    expect(html).toContain('rel="canonical" href="https://za-rulem.org/blog/bez-rubriki"');
  });
});

describe('/blog/{category}/{slug}: канонический адрес статьи', () => {
  it('отдаёт 200, обложку в og:image и BlogPosting в JSON-LD', async () => {
    const html = await renderPost('toplivo', 'kak-prikurit-avto', cms({ 'kak-prikurit-avto': POST }));

    expect(html).toContain('class="post-cover"');
    expect(html).toContain('og:image" content="https://za-rulem.org/media/cover.png"');
    expect(html).toContain('rel="canonical" href="https://za-rulem.org/blog/toplivo/kak-prikurit-avto"');
    expect(html).toContain('"@type":"BlogPosting"');
    expect(html).toContain('"@type":"BreadcrumbList"');
  });

  it('крошки: главная, блог, рубрика, пост', async () => {
    const html = await renderPost('toplivo', 'kak-prikurit-avto', cms({ 'kak-prikurit-avto': POST }));
    const crumbs = html.slice(0, html.indexOf('</nav>', html.indexOf('breadcrumbs')));

    expect(crumbs).toContain('href="/"');
    expect(crumbs).toContain('href="/blog"');
    expect(crumbs).toContain('href="/blog/toplivo"');
    expect(crumbs).toContain('Топливо');
  });

  it('чужая рубрика в адресе — 301 на канонический адрес', async () => {
    const html = await renderPost('trassy', 'kak-prikurit-avto', cms({ 'kak-prikurit-avto': POST }));

    expect(html).toBe('');
  });

  it('несуществующая статья — 404', async () => {
    await expect(renderPost('toplivo', 'net-takogo', cms({}))).rejects.toThrow(/404/);
  });
});
