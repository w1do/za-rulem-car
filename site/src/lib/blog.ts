import type { Category, Post } from './cms/types';
import { routes } from './routes';

/**
 * Блог: публичный адрес поста `/blog/{slug}`, кроме рубрики `trassy` —
 * её посты живут по `/blog/trassy/{road}`, где `slug` поста равен коду трассы
 * (docs/seo/content-plan.md §3).
 */

export const TRASSY_CATEGORY_SLUG = 'trassy';

export function trassyCategoryIds(categories: readonly Category[]): ReadonlySet<number> {
  const ids = new Set<number>();
  for (const category of categories) {
    if (category.slug === TRASSY_CATEGORY_SLUG) ids.add(category.id);
  }
  return ids;
}

export function isTrassyPost(post: Post, trassyIds: ReadonlySet<number>): boolean {
  if (post.primary_category_id !== null && trassyIds.has(post.primary_category_id)) return true;
  return post.categories.some((id) => trassyIds.has(id));
}

export function blogPostPath(post: Post, trassyIds: ReadonlySet<number>): string {
  return isTrassyPost(post, trassyIds) ? routes.blogRoad(post.slug) : routes.blogPost(post.slug);
}

/** `/blog/{slug}` для поста рубрики `trassy` отдаёт 301 на страницу трассы. */
export function trassyRedirectPath(post: Post, trassyIds: ReadonlySet<number>): string | null {
  return isTrassyPost(post, trassyIds) ? routes.blogRoad(post.slug) : null;
}

/** Canonical листинга не зависит от курсора: страницы пагинации не индексируются. */
export function blogPageCanonical(_cursor: string | null = null): string {
  return routes.blog();
}

export function isBlogPageIndexable(cursor: string | null): boolean {
  return cursor === null || cursor === '';
}

/** Ссылка на страницу листинга: cursor — из meta ответа CMS. */
export function blogPagePath(cursor: string | null): string {
  return cursor === null || cursor === ''
    ? routes.blog()
    : `${routes.blog()}?cursor=${encodeURIComponent(cursor)}`;
}
