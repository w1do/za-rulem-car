import type { ReviewEntry, ServiceEntry } from './cms/collections';
import { readNumber, readText } from './cms/values';
import { formatDate } from './format';

/** Отзыв для блока страницы: поля CMS сведены к тому, что видно на сайте. */
export interface ReviewItem {
  readonly author: string;
  readonly rating: number | null;
  readonly text: string | null;
  readonly date: string | null;
  readonly source: string | null;
  readonly service: string | null;
}

const SOURCE_LABELS: Readonly<Record<string, string>> = {
  site: 'Отзыв с сайта',
  yandex: 'Яндекс Карты',
  '2gis': '2ГИС',
  vk: 'ВКонтакте',
};

export function reviewSourceLabel(source: string | null): string | null {
  if (source === null) return null;
  return SOURCE_LABELS[source] ?? source;
}

/**
 * Отзывы города: записи `reviews` с `city` = публичный slug города.
 * Отзывов без города и без текста в блок не берём — это подпись без содержания.
 */
export function cityReviewItems(
  reviews: readonly ReviewEntry[],
  services: readonly ServiceEntry[],
  citySlug: string,
  limit = 3,
): readonly ReviewItem[] {
  const items: ReviewItem[] = [];
  for (const review of reviews) {
    if (items.length >= limit) break;
    if (readText(review.values.city) !== citySlug) continue;
    const text = readText(review.values.text);
    if (text === null) continue;
    const serviceSlug = readText(review.values.service);
    const service = serviceSlug === null ? undefined : services.find((entry) => entry.slug === serviceSlug);
    items.push({
      author: readText(review.values.author) ?? review.title,
      rating: readNumber(review.values.rating),
      text,
      date: formatDate(readText(review.values.date)),
      source: reviewSourceLabel(readText(review.values.source)),
      service: service === undefined ? null : readText(service.values.name) ?? service.title,
    });
  }
  return items;
}
