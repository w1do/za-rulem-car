import type { HomeSectionEntry } from '@/lib/cms/collections';
import type { SiteContent } from '@/lib/cms/content';

/** Общий контракт секций главной: запись CMS + срез опубликованного контента. */
export interface HomeSectionProps {
  readonly section: HomeSectionEntry;
  readonly content: SiteContent;
}
