import type { Category, Post } from './cms/types';
import { postTitle } from './cms/content';
import { readText } from './cms/values';
import { formatDate } from './format';
import { readingTime } from './reading-time';
import { routes, TRASSY_ROUTE_SEGMENT } from './routes';

/**
 * Блог: публичный адрес поста `/blog/{category}/{slug}`, где `category` — слаг
 * основной рубрики из CMS. Исключение — рубрика `trassy`: её посты живут на
 * страницах трасс `/blog/trassy/{road}`, где `slug` поста равен коду трассы
 * (docs/seo/content-plan.md §3).
 */

export const TRASSY_CATEGORY_SLUG = TRASSY_ROUTE_SEGMENT;

export function trassyCategoryIds(categories: readonly Category[]): ReadonlySet<number> {
  const ids = new Set<number>();
  for (const category of categories) {
    if (category.slug === TRASSY_CATEGORY_SLUG) ids.add(category.id);
  }
  return ids;
}

/** Рубрики `trassy` в CMS может не быть — тогда пост трассой не считается. */
export function isTrassyPost(post: Post, categories: readonly Category[]): boolean {
  const ids = trassyCategoryIds(categories);
  if (post.primary_category_id !== null && ids.has(post.primary_category_id)) return true;
  return post.categories.some((id) => ids.has(id));
}

/** Пост входит в рубрику: основная или одна из дополнительных (`categories[]`). */
export function isPostInCategory(post: Post, category: Category): boolean {
  return post.primary_category_id === category.id || post.categories.includes(category.id);
}

/** Основная рубрика поста: `primary_category_id`, запасной вариант — `categories[]`. */
export function postCategory(post: Post, categories: readonly Category[]): Category | null {
  const byId = new Map<number, Category>(categories.map((category) => [category.id, category]));
  if (post.primary_category_id !== null) {
    const primary = byId.get(post.primary_category_id);
    if (primary !== undefined) return primary;
  }
  for (const id of post.categories) {
    const category = byId.get(id);
    if (category !== undefined) return category;
  }
  return null;
}

/**
 * У рубрики `trassy` страницы-листинга нет: её посты открываются страницами
 * трасс, а навигация идёт фильтром на `/blog`. Остальные рубрики — обычные
 * индексируемые страницы `/blog/{category}`.
 */
export function isBlogCategoryPage(category: Category): boolean {
  return category.slug !== TRASSY_CATEGORY_SLUG;
}

/** `/blog/{slug}` для поста рубрики `trassy` отдаёт 301 на страницу трассы. */
export function trassyRedirectPath(post: Post, categories: readonly Category[]): string | null {
  return isTrassyPost(post, categories) ? routes.blogRoad(post.slug) : null;
}

export function blogPostPath(post: Post, categories: readonly Category[]): string {
  if (isTrassyPost(post, categories)) return routes.blogRoad(post.slug);
  const category = postCategory(post, categories);
  return category === null
    ? routes.blogPost(post.slug)
    : routes.blogCategoryPost(category.slug, post.slug);
}

/** `/blog/{category}` страницы рубрики; `trassy` сюда не попадает (см. `isBlogCategoryPage`). */
export function blogCategoryPath(category: Category): string {
  return routes.blogCategory(category.slug);
}

export type BlogTarget =
  | { readonly kind: 'category'; readonly category: Category }
  | { readonly kind: 'post'; readonly post: Post; readonly category: Category | null }
  | { readonly kind: 'redirect'; readonly location: string }
  | { readonly kind: 'not-found' };

/**
 * `/blog/{segment}` — единственный обработчик односегментных адресов блога:
 * рубрика отдаёт листинг, пост уходит одним 301 на канонический адрес,
 * остальное — 404.
 */
export function resolveBlogIndexTarget(
  segment: string,
  categories: readonly Category[],
  post: Post | null,
): BlogTarget {
  const category = categories.find((entry) => entry.slug === segment && isBlogCategoryPage(entry));
  if (category !== undefined) return { kind: 'category', category };
  if (post === null) return { kind: 'not-found' };

  const canonical = blogPostPath(post, categories);
  if (canonical !== `${routes.blog()}/${segment}`) return { kind: 'redirect', location: canonical };
  return { kind: 'post', post, category: postCategory(post, categories) };
}

/**
 * `/blog/{category}/{segment}`: канонический адрес поста отдаёт страницу,
 * расхождение (чужая рубрика, пост без рубрики) — один 301 на канонический.
 */
export function resolveBlogPostTarget(
  categorySegment: string,
  segment: string,
  categories: readonly Category[],
  post: Post | null,
): BlogTarget {
  if (post === null) return { kind: 'not-found' };

  const canonical = blogPostPath(post, categories);
  if (canonical !== `${routes.blog()}/${categorySegment}/${segment}`) {
    return { kind: 'redirect', location: canonical };
  }
  return { kind: 'post', post, category: postCategory(post, categories) };
}

/** Размеры обложки по умолчанию: CMS отдаёт картинку без собственных width/height. */
export const BLOG_COVER_WIDTH = 640;
export const BLOG_COVER_HEIGHT = 360;

export interface BlogCover {
  readonly url: string;
  readonly alt: string | null;
  readonly width: number;
  readonly height: number;
}

/** Данные карточки поста: одна форма для листинга блога, рубрик и главной. */
export interface BlogCardItem {
  readonly href: string;
  readonly title: string;
  readonly note: string | null;
  readonly date: string | null;
  readonly cover: BlogCover | null;
  /**
   * Минуты чтения по полному тексту поста (тело и блоки), а не по короткому
   * описанию: `null` — текста в записи нет, подпись в карточке не выводится.
   */
  readonly readingMinutes: number | null;
  /** Рубрика карточки; `href` пуст, если страницы рубрики нет (`trassy`). */
  readonly category: { readonly name: string; readonly href: string | null } | null;
}

/** Текст поста целиком: тело записи плюс markdown всех блоков. */
function postCardText(post: Post): string {
  return [post.body, ...post.blocks.map((block) => block.markdown)]
    .filter((part): part is string => part !== null && part.trim() !== '')
    .join('\n\n');
}

/** Минуты чтения карточки: считаются по всему тексту, пустая запись — `null`. */
export function postReadingMinutes(post: Post): number | null {
  const text = postCardText(post);
  return text === '' ? null : readingTime(text);
}

export function blogCardItem(post: Post, categories: readonly Category[]): BlogCardItem {
  const category = postCategory(post, categories);
  return {
    href: blogPostPath(post, categories),
    title: postTitle(post),
    note: readText(post.seo?.description),
    date: formatDate(post.published_at),
    readingMinutes: postReadingMinutes(post),
    cover:
      post.cover === null
        ? null
        : {
            url: post.cover.url,
            alt: readText(post.cover.alt),
            width: post.cover.width ?? BLOG_COVER_WIDTH,
            height: post.cover.height ?? BLOG_COVER_HEIGHT,
          },
    category:
      category === null
        ? null
        : {
            name: readText(category.name) ?? category.slug,
            href: isBlogCategoryPage(category) ? blogCategoryPath(category) : null,
          },
  };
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
