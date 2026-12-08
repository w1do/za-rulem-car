import type { FaqEntry } from './cms/collections';
import { readBoolean, readText } from './cms/values';
import type { FaqItem, JsonLdObject } from './seo';
import { faqPageJsonLd } from './seo';

/**
 * Вопросы для разметки FAQPage. Берём только опубликованные записи и только те,
 * где заполнен `answer_short`: по docs/seo/content-plan.md §2.7 он идёт и в блок
 * хаба, и в Schema.org.
 */
export function faqJsonLdItems(entries: readonly FaqEntry[]): readonly FaqItem[] {
  const items: FaqItem[] = [];
  for (const entry of entries) {
    if (readBoolean(entry.values.is_published) === false) continue;
    const answer = readText(entry.values.answer_short);
    if (answer === null) continue;
    items.push({ question: readText(entry.values.question) ?? entry.title, answer });
  }
  return items;
}

/** Разметка хаба `/voprosy`: пустой список вопросов — FAQPage не выводим. */
export function faqHubJsonLd(entries: readonly FaqEntry[]): readonly JsonLdObject[] {
  const items = faqJsonLdItems(entries);
  return items.length === 0 ? [] : [faqPageJsonLd(items)];
}
