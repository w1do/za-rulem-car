import { CMS_PAGE_SLUGS } from '../routes';
import { getCmsClient } from './index';
import type { Page } from './types';

/**
 * Информационные страницы CMS (`/about`, `/privacy-policy`, …). Списка страниц
 * публичный API не отдаёт, поэтому читаем известные слаги по одному; кэш клиента
 * с TTL не даёт дёргать CMS на каждый запрос.
 */
export async function loadCmsPage(slug: string): Promise<Page | null> {
  try {
    return await getCmsClient().page(slug);
  } catch (error) {
    console.warn(`[site] страница «${slug}»: CMS недоступна —`, error instanceof Error ? error.message : error);
    return null;
  }
}

export async function loadPublishedCmsPages(): Promise<readonly Page[]> {
  const pages = await Promise.all(CMS_PAGE_SLUGS.map((slug) => loadCmsPage(slug)));
  return pages.filter((page): page is Page => page !== null && page.status === 'published');
}

/** Страница маршрута: только опубликованная запись CMS, иначе `null` и 404. */
export async function loadPublishedPage(slug: string): Promise<Page | null> {
  const page = await loadCmsPage(slug);
  return page !== null && page.status === 'published' ? page : null;
}
