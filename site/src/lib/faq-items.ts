import { readBoolean, readNumber, readSlugList, readText } from './cms/values';
import type { Entry, FaqItemValues } from './cms/types';

/**
 * Запись FAQ в виде, с которым работает компонент. `pages` и `cities` — уже
 * разобранные списки slug-ов; пустой список значит «общая запись».
 */
export interface FaqItem {
  readonly question: string;
  readonly answer: string;
  readonly shortAnswer: string | null;
  readonly category: string | null;
  readonly sort: number | null;
  readonly sourceUrl: string | null;
  readonly pages: readonly string[];
  readonly cities: readonly string[];
}

/** Вопросы одной категории; `null` — общие записи без категории. */
export interface FaqGroup {
  readonly category: string | null;
  readonly items: readonly FaqItem[];
}

/**
 * Минимальный вопрос: наборы старого сайта знают только текст вопроса и ответ,
 * остальные поля у них пустые.
 */
export type FaqSourceItem = Pick<FaqItem, 'question' | 'answer'> & Partial<FaqItem>;

function toFaqItem(item: FaqSourceItem): FaqItem {
  return {
    question: item.question,
    answer: item.answer,
    shortAnswer: item.shortAnswer ?? null,
    category: item.category ?? null,
    sort: item.sort ?? null,
    sourceUrl: item.sourceUrl ?? null,
    pages: item.pages ?? [],
    cities: item.cities ?? [],
  };
}

export interface FaqSelection {
  /** Слаг страницы: записи с `pages` без него в набор не попадают. */
  readonly slug?: string | null;
  /** Публичный slug города: сужает записи с `cities`. */
  readonly city?: string | null;
  /** Категория: оставляет её записи и общие без категории. */
  readonly category?: string | null;
}

/** Список slug-ов из text-поля CMS: через запятую, без пустых и регистра. */
export function splitSlugList(value: string | null): readonly string[] {
  return readSlugList(value).map((part) => part.toLowerCase());
}

/**
 * Запись коллекции `faq-items` в модель компонента. Без `question` или `answer`
 * запись не выводится: страница не должна показывать пустой вопрос, а факт
 * попадает в консоль сборки.
 */
export function readFaqItem(entry: Entry<FaqItemValues>): FaqItem | null {
  const question = readText(entry.values.question);
  const answer = readText(entry.values.answer);
  if (question === null || answer === null) {
    console.warn(`[site] faq-items «${entry.slug}»: нет question или answer — пропуск`);
    return null;
  }
  return {
    question,
    answer,
    shortAnswer: readText(entry.values.short_answer),
    category: readText(entry.values.category),
    sort: readNumber(entry.values.sort),
    sourceUrl: readText(entry.values.source_url),
    pages: splitSlugList(readText(entry.values.pages)),
    cities: splitSlugList(readText(entry.values.cities)),
  };
}

/** Отбор: опубликовано, подходит по странице, городу и категории. */
function matches(item: FaqItem, selection: FaqSelection): boolean {
  const slug = selection.slug?.toLowerCase() ?? null;
  if (slug !== null && item.pages.length > 0 && !item.pages.includes(slug)) return false;

  const city = selection.city?.toLowerCase() ?? null;
  if (city !== null && item.cities.length > 0 && !item.cities.includes(city)) return false;

  const category = selection.category?.toLowerCase() ?? null;
  if (category !== null && item.category !== null && item.category.toLowerCase() !== category) {
    return false;
  }
  return true;
}

function sortValue(item: FaqItem): number {
  return item.sort ?? Number.MAX_SAFE_INTEGER;
}

/**
 * Набор вопросов для компонента: совпадения по слагу, городу и категории плюс
 * общие записи, сгруппированные по категориям. Внутри группы — по `sort`, затем
 * по тексту вопроса; группы — по минимальному `sort`, общие в конце.
 */
export function selectFaqItems(
  entries: readonly Entry<FaqItemValues>[],
  selection: FaqSelection = {},
): readonly FaqGroup[] {
  const selected: FaqItem[] = [];
  for (const entry of entries) {
    if (readBoolean(entry.values.is_published) === false) continue;
    const item = readFaqItem(entry);
    if (item === null || !matches(item, selection)) continue;
    selected.push(item);
  }
  return groupFaqItems(selected);
}

/**
 * Набор вопросов страницы: отобранные записи CMS, отобранные по слагу, городу и
 * категории, а если совпадений нет — готовый набор из старого источника. Пока
 * коллекция `faq-items` не заполнена, страница показывает прежние вопросы, а не
 * пустой блок; `FAQPage` собирается из того же набора, что и видимый аккордеон.
 */
export function faqGroupsFor(
  entries: readonly Entry<FaqItemValues>[],
  selection: FaqSelection = {},
  fallback: readonly FaqSourceItem[] = [],
): readonly FaqGroup[] {
  const groups = selectFaqItems(entries, selection);
  if (groups.length > 0) return groups;
  return fallback.length === 0 ? groups : groupFaqItems(fallback);
}

/**
 * Порядок категорий в аккордеоне. Это редакционная последовательность сайта:
 * доставка топлива, техпомощь, цены, очереди. `sort` в CMS задаёт место вопроса
 * внутри категории, а не порядок категорий, поэтому одинаковые `sort` в разных
 * группах не перемешивают их между собой.
 */
const CATEGORY_ORDER: readonly string[] = [
  'Доставка топлива',
  'Техпомощь на дороге',
  'Цены на топливо',
  'Очереди на АЗС',
];

/** Место категории: известные — по списку, неизвестные — после них, общие — в конце. */
function categoryRank(category: string | null): number {
  if (category === null) return Number.MAX_SAFE_INTEGER;
  const index = CATEGORY_ORDER.indexOf(category);
  return index === -1 ? CATEGORY_ORDER.length : index;
}

/** Группировка готового набора: категории по редакционному порядку, общие в конце. */
export function groupFaqItems(source: readonly FaqSourceItem[]): readonly FaqGroup[] {
  const byCategory = new Map<string | null, FaqItem[]>();
  for (const raw of source) {
    const item = toFaqItem(raw);
    const group = byCategory.get(item.category) ?? [];
    group.push(item);
    byCategory.set(item.category, group);
  }
  const groups: FaqGroup[] = [];
  for (const [category, items] of byCategory) {
    const sorted = [...items].sort(
      (left, right) => sortValue(left) - sortValue(right) || left.question.localeCompare(right.question, 'ru'),
    );
    groups.push({ category, items: sorted });
  }
  groups.sort((left, right) => {
    const leftSort = left.items[0] === undefined ? Number.MAX_SAFE_INTEGER : sortValue(left.items[0]);
    const rightSort = right.items[0] === undefined ? Number.MAX_SAFE_INTEGER : sortValue(right.items[0]);
    return (
      categoryRank(left.category) - categoryRank(right.category) ||
      leftSort - rightSort ||
      (left.category ?? '').localeCompare(right.category ?? '', 'ru')
    );
  });
  return groups;
}

/** Плоский список вопросов набора: для счётчиков и разметки. */
export function flattenFaqGroups(groups: readonly FaqGroup[]): readonly FaqItem[] {
  return groups.flatMap((group) => group.items);
}
