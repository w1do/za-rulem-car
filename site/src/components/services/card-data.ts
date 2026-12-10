import type { ServiceCityEntry, ServiceEntry } from '@/lib/cms/collections';
import { readMoneyMinor, readText } from '@/lib/cms/values';
import { formatRublesPrefix } from '@/lib/format';

/**
 * Данные карточки услуги для главной и хаба услуг: заголовок, тег ветки и цена
 * собираются одинаково, поэтому карточки на двух страницах не расходятся.
 * Функции чистые — источник записей у страниц свой.
 */

/**
 * Короткие названия веток услуг: ветка — запись с пустым `parent_slug`,
 * в пилюлю-тег идёт её `short_name`, иначе название записи.
 */
export function serviceGroupTags(services: readonly ServiceEntry[]): ReadonlyMap<string, string> {
  const tags = new Map<string, string>();
  for (const entry of services) {
    if (readText(entry.values.parent_slug) !== null) continue;
    tags.set(entry.slug, readText(entry.values.short_name) ?? entry.title);
  }
  return tags;
}

/** Заголовок карточки: короткое название услуги, иначе полное. */
export function serviceCardTitle(service: ServiceEntry): string {
  return readText(service.values.short_name) ?? readText(service.values.name) ?? service.title;
}

/**
 * Цена карточки: сначала цена записи «услуга × город», затем общая цена услуги.
 * Нет ни одной — строки с ценой в карточке не будет.
 */
export function serviceCardPrice(service: ServiceEntry, entry: ServiceCityEntry | null): string | null {
  const cityPrice = entry === undefined || entry === null ? null : readMoneyMinor(entry.values.price_from);
  return formatRublesPrefix(cityPrice ?? readMoneyMinor(service.values.price_from));
}
