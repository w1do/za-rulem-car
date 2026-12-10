import { describe, expect, it } from 'vitest';
import {
  blogCardItem,
  blogCategoryPath,
  blogPageCanonical,
  blogPagePath,
  blogPostPath,
  isBlogCategoryPage,
  isBlogPageIndexable,
  isTrassyPost,
  postCategory,
  resolveBlogIndexTarget,
  resolveBlogPostTarget,
  trassyCategoryIds,
  trassyRedirectPath,
} from '../src/lib/blog';
import { makeCategory, makePost } from './fixtures/cms';

const categories = [
  makeCategory(20, 'toplivo', 'Топливо'),
  makeCategory(22, 'akb', 'Аккумулятор и мороз'),
  makeCategory(23, 'trassy', 'Трассы'),
];

describe('рубрика trassy', () => {
  it('определяет рубрику по id категории', () => {
    expect([...trassyCategoryIds(categories)]).toEqual([23]);
    expect(isTrassyPost(makePost('m-4', 'М-4', { categories: [23] }), categories)).toBe(true);
    expect(isTrassyPost(makePost('m-4', 'М-4', { primary_category_id: 23 }), categories)).toBe(true);
    expect(isTrassyPost(makePost('kak', 'Как', { categories: [20] }), categories)).toBe(false);
  });

  it('пост трассы получает адрес /blog/trassy/{road}', () => {
    const post = makePost('m-4', 'М-4', { categories: [23] });
    expect(blogPostPath(post, categories)).toBe('/blog/trassy/m-4');
    expect(trassyRedirectPath(post, categories)).toBe('/blog/trassy/m-4');
  });
});

describe('адрес поста строится по рубрике', () => {
  it('основная рубрика задаёт сегмент адреса', () => {
    const post = makePost('pochemu-ne-zavoditsya', 'Почему не заводится', { primary_category_id: 22 });
    expect(postCategory(post, categories)?.slug).toBe('akb');
    expect(blogPostPath(post, categories)).toBe('/blog/akb/pochemu-ne-zavoditsya');
  });

  it('пост без основной рубрики берёт рубрику из categories[]', () => {
    const post = makePost('kak-prikurit-avto', 'Как прикурить', { categories: [20] });
    expect(blogPostPath(post, categories)).toBe('/blog/toplivo/kak-prikurit-avto');
  });

  it('пост без рубрики остаётся на /blog/{slug}', () => {
    const post = makePost('bez-rubriki', 'Без рубрики');
    expect(postCategory(post, categories)).toBeNull();
    expect(blogPostPath(post, categories)).toBe('/blog/bez-rubriki');
    expect(trassyRedirectPath(post, categories)).toBeNull();
  });

  it('рубрика trassy страницы-листинга не имеет', () => {
    expect(isBlogCategoryPage(makeCategory(20, 'toplivo'))).toBe(true);
    expect(isBlogCategoryPage(makeCategory(23, 'trassy'))).toBe(false);
    expect(blogCategoryPath(makeCategory(20, 'toplivo'))).toBe('/blog/toplivo');
  });
});

describe('резолв /blog/{segment}', () => {
  it('известная рубрика отдаёт листинг', () => {
    const target = resolveBlogIndexTarget('akb', categories, null);
    expect(target).toEqual({ kind: 'category', category: categories[1] });
  });

  it('пост уходит одним 301 на рубричный адрес', () => {
    const post = makePost('kak-prikurit-avto', 'Как прикурить', { primary_category_id: 20 });
    expect(resolveBlogIndexTarget('kak-prikurit-avto', categories, post)).toEqual({
      kind: 'redirect',
      location: '/blog/toplivo/kak-prikurit-avto',
    });
  });

  it('пост без рубрики отдаёт страницу без редиректа', () => {
    const post = makePost('bez-rubriki', 'Без рубрики');
    expect(resolveBlogIndexTarget('bez-rubriki', categories, post)).toEqual({
      kind: 'post',
      post,
      category: null,
    });
  });

  it('пост трассы уходит на страницу трассы', () => {
    const post = makePost('m-4', 'М-4', { categories: [23] });
    expect(resolveBlogIndexTarget('m-4', categories, post)).toEqual({
      kind: 'redirect',
      location: '/blog/trassy/m-4',
    });
  });

  it('неизвестный сегмент без поста — 404', () => {
    expect(resolveBlogIndexTarget('net-takogo', categories, null)).toEqual({ kind: 'not-found' });
  });

  it('хаб рубрики trassy не создаётся: сегмент ищет пост и без него даёт 404', () => {
    expect(resolveBlogIndexTarget('trassy', categories, null)).toEqual({ kind: 'not-found' });
  });
});

describe('резолв /blog/{category}/{slug}', () => {
  const post = makePost('pochemu-ne-zavoditsya', 'Почему не заводится', { primary_category_id: 22 });

  it('канонический адрес отдаёт страницу', () => {
    expect(resolveBlogPostTarget('akb', 'pochemu-ne-zavoditsya', categories, post)).toEqual({
      kind: 'post',
      post,
      category: categories[1],
    });
  });

  it('чужая рубрика даёт 301 на канонический адрес', () => {
    expect(resolveBlogPostTarget('toplivo', 'pochemu-ne-zavoditsya', categories, post)).toEqual({
      kind: 'redirect',
      location: '/blog/akb/pochemu-ne-zavoditsya',
    });
  });

  it('пост без рубрики уходит на /blog/{slug}', () => {
    const plain = makePost('bez-rubriki', 'Без рубрики');
    expect(resolveBlogPostTarget('akb', 'bez-rubriki', categories, plain)).toEqual({
      kind: 'redirect',
      location: '/blog/bez-rubriki',
    });
  });

  it('несуществующий пост — 404', () => {
    expect(resolveBlogPostTarget('akb', 'net-takogo', categories, null)).toEqual({ kind: 'not-found' });
  });
});

describe('карточка поста', () => {
  it('берёт обложку, рубрику и дату из записи CMS', () => {
    const post = makePost('kak-prikurit-avto', 'Как прикурить', {
      primary_category_id: 20,
      cover: { id: 5, url: '/media/cover.png', alt: 'Схема прикуривания', width: 1200, height: 675 },
      seo: {
        title: null,
        description: 'Порядок проводов и полярность',
        canonical: null,
        robots: null,
        og_title: null,
        og_description: null,
        og_image: null,
      },
    });
    expect(blogCardItem(post, categories)).toEqual({
      href: '/blog/toplivo/kak-prikurit-avto',
      title: 'Как прикурить',
      note: 'Порядок проводов и полярность',
      date: '8 декабря 2026 г.',
      cover: { url: '/media/cover.png', alt: 'Схема прикуривания', width: 1200, height: 675 },
      // Текста в записи нет: время чтения в карточке не выводится
      readingMinutes: null,
      category: { name: 'Топливо', href: '/blog/toplivo' },
    });
  });

  it('без обложки оставляет плейсхолдер, без рубрики — пустой бейдж', () => {
    const item = blogCardItem(makePost('bez-rubriki', 'Без рубрики'), categories);
    expect(item.cover).toBeNull();
    expect(item.category).toBeNull();
  });

  it('у рубрики trassy бейдж без ссылки: страницы рубрики нет', () => {
    const post = makePost('m-4', 'М-4', { categories: [23] });
    const item = blogCardItem(post, categories);
    expect(item.href).toBe('/blog/trassy/m-4');
    expect(item.category).toEqual({ name: 'Трассы', href: null });
  });
});

describe('пагинация блога курсором', () => {
  it('canonical не зависит от курсора', () => {
    expect(blogPageCanonical()).toBe('/blog');
    expect(blogPageCanonical(null)).toBe('/blog');
    expect(blogPageCanonical('cursor-2')).toBe('/blog');
  });

  it('страницы пагинации закрыты от индексации', () => {
    expect(isBlogPageIndexable(null)).toBe(true);
    expect(isBlogPageIndexable('')).toBe(true);
    expect(isBlogPageIndexable('cursor-2')).toBe(false);
  });

  it('строит ссылку следующей страницы', () => {
    expect(blogPagePath(null)).toBe('/blog');
    expect(blogPagePath('cursor-2')).toBe('/blog?cursor=cursor-2');
  });
});
