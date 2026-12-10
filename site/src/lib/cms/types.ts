export interface MoneyValue {
  readonly amount_minor: number;
  readonly currency: string;
}

export interface ImageValue {
  readonly id: number;
  readonly url: string;
  readonly alt?: string | null;
  readonly width?: number | null;
  readonly height?: number | null;
}

export interface SeoFields {
  readonly title: string | null;
  readonly description: string | null;
  readonly keywords?: string | null;
  readonly canonical: string | null;
  readonly robots: string | null;
  readonly og_title: string | null;
  readonly og_description: string | null;
  readonly og_image: string | null;
  readonly twitter_card?: string | null;
  readonly json_ld?: Record<string, unknown> | null;
}

export interface PaginationMeta {
  readonly per_page: number;
  readonly current_page: number;
  readonly last_page: number;
  readonly total: number;
}

export interface CursorMeta {
  readonly per_page: number;
  readonly next_cursor: string | null;
  readonly prev_cursor: string | null;
}

export interface Envelope<TData, TMeta = Record<string, unknown>> {
  readonly data: TData;
  readonly meta?: TMeta;
}

/** Запись коллекции CMS; `values` — значения полей, типизированные по коллекции. */
export interface Entry<TValues> {
  readonly id: number;
  readonly collection: string;
  readonly title: string;
  readonly title_translations?: Record<string, string> | null;
  readonly slug: string;
  readonly status: string;
  readonly published_at: string | null;
  readonly position: number;
  readonly values: TValues;
  readonly values_raw?: Record<string, unknown> | null;
  readonly path: string | null;
  readonly url: string | null;
  readonly seo_title: string | null;
  readonly seo_description: string | null;
}

export interface PostBlock {
  readonly id: string;
  readonly title: string;
  readonly markdown: string;
}

export interface Post {
  readonly id: number;
  readonly title: string;
  readonly slug: string;
  readonly body: string | null;
  readonly locale: string;
  readonly status: string;
  readonly scheduled_at: string | null;
  readonly published_at: string | null;
  readonly is_index: boolean;
  readonly is_featured: boolean;
  readonly primary_category_id: number | null;
  readonly path: string | null;
  readonly url: string | null;
  readonly blocks: readonly PostBlock[];
  readonly categories: readonly number[];
  readonly tags: readonly string[];
  readonly seo: SeoFields | null;
  readonly cover: ImageValue | null;
  readonly banner: ImageValue | null;
}

export interface City {
  readonly id: number;
  readonly name: string;
  readonly slug: string;
  readonly region_name: string | null;
  readonly federal_district: string | null;
  readonly population: number | null;
  readonly latitude: string | null;
  readonly longitude: string | null;
  readonly path: string | null;
  readonly url: string | null;
  readonly seo: SeoFields | null;
}

export interface Category {
  readonly id: number;
  readonly name: string;
  readonly slug: string;
  readonly parent_id: number | null;
  readonly is_index: boolean;
  readonly full_path: string | null;
  readonly url: string | null;
  readonly seo: SeoFields | null;
}

export interface Page {
  readonly id: number;
  readonly title: string;
  readonly slug: string;
  readonly body: string | null;
  readonly locale: string;
  readonly status: string;
  readonly published_at: string | null;
  readonly is_index: boolean;
  readonly path: string | null;
  readonly url: string | null;
  readonly seo: SeoFields | null;
}

/**
 * Запись коллекции `faq-items`: вопрос, ответ и привязки к страницам и городам.
 * `pages` и `cities` — списки slug-ов через запятую; пустой список делает
 * запись общей и добирает её в любой набор.
 */
export interface FaqItemValues {
  readonly question?: string | null;
  readonly answer?: string | null;
  /** Короткий ответ для превью и разметки; без него карточка показывает `answer`. */
  readonly short_answer?: string | null;
  readonly category?: string | null;
  readonly sort?: number | null;
  readonly source_url?: string | null;
  readonly pages?: string | null;
  readonly cities?: string | null;
  readonly is_published?: boolean | null;
}

/** Ответ `GET /api/v1/content/resolve?path=`: тип записи и сама запись. */
export interface ResolvedPath {
  readonly type: string;
  readonly id: number;
  readonly entity: ResolvedEntity;
}

export type ResolvedEntity = Post | Page | City | Category | Entry<Record<string, unknown>>;
