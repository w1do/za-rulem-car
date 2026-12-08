import { getCmsClient } from './cms';
import { emptySiteContent, loadSiteContent } from './cms/content';
import { loadPublishedCmsPages } from './cms/pages';
import { getLegacyChatConfig } from './legacy/config';
import { collectSitemapEntries } from './sitemap';
import type { SitemapEntry } from './sitemap';

/** Адреса карты сайта: опубликованный контент CMS плюс статические хабы. */
export async function loadSitemapEntries(siteUrl: string): Promise<readonly SitemapEntry[]> {
  let content = emptySiteContent();
  try {
    content = await loadSiteContent(getCmsClient());
  } catch (error) {
    console.warn('[site] sitemap без данных CMS:', error instanceof Error ? error.message : error);
  }

  return collectSitemapEntries(content, siteUrl, await loadPublishedCmsPages(), {
    chatEnabled: getLegacyChatConfig().enabled,
  });
}
