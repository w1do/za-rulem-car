import { describe, expect, it } from 'vitest';
import {
  blogPageCanonical,
  blogPagePath,
  blogPostPath,
  isBlogPageIndexable,
  isTrassyPost,
  trassyCategoryIds,
  trassyRedirectPath,
} from '../src/lib/blog';
import { makeCategory, makePost } from './fixtures/cms';

const categories = [makeCategory(20, 'toplivo'), makeCategory(23, 'trassy')];
const trassyIds = trassyCategoryIds(categories);

describe('рубрика trassy', () => {
  it('определяет рубрику по id категории', () => {
    expect([...trassyIds]).toEqual([23]);
    expect(isTrassyPost(makePost('m-4', 'М-4', { categories: [23] }), trassyIds)).toBe(true);
    expect(isTrassyPost(makePost('m-4', 'М-4', { primary_category_id: 23 }), trassyIds)).toBe(true);
    expect(isTrassyPost(makePost('kak', 'Как', { categories: [20] }), trassyIds)).toBe(false);
  });

  it('пост трассы получает адрес /blog/trassy/{road}', () => {
    const post = makePost('m-4', 'М-4', { categories: [23] });
    expect(blogPostPath(post, trassyIds)).toBe('/blog/trassy/m-4');
    expect(trassyRedirectPath(post, trassyIds)).toBe('/blog/trassy/m-4');
  });

  it('обычный пост живёт в /blog/{slug} и не редиректит', () => {
    const post = makePost('kak-prikurit-avto', 'Как прикурить', { categories: [20] });
    expect(blogPostPath(post, trassyIds)).toBe('/blog/kak-prikurit-avto');
    expect(trassyRedirectPath(post, trassyIds)).toBeNull();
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
