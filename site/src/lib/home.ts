import { HOME_SECTION_KINDS } from './cms/collections';
import type { HomeSectionEntry, HomeSectionKind, ServiceEntry } from './cms/collections';
import type { SiteContent } from './cms/content';
import { readBoolean, readNumber, readText } from './cms/values';
import type { City } from './cms/types';
import { publicCitySlug } from './cities';
import { faqGroupsFor } from './faq-items';
import type { FaqGroup } from './faq-items';
import { homeMapData } from './home-map';
import type { FaqItem } from './seo';

/**
 * Сборка главной: какие секции CMS показывать, в каком порядке и чем их
 * заполнить. Порядок задаёт `sort` записи, а не шаблон: редактор управляет
 * и составом, и последовательностью. Секция без данных не попадает в план,
 * поэтому пустых блоков на странице не бывает — прячет сервер, а не CSS.
 */

export interface HomeSectionPlanItem {
  readonly kind: HomeSectionKind;
  readonly section: HomeSectionEntry;
}

/** Секции, которые заполняются записями коллекций: без записей их не рендерим. */
const DATA_KINDS: ReadonlySet<HomeSectionKind> = new Set([
  'services',
  'map',
  'cities',
  'partners',
  'cases',
  'blog',
  'reviews',
  'faq',
  'numbers',
]);

/** Текстовые секции: содержимое — тело записи CMS, без него блок пустой. */
const TEXT_KINDS: ReadonlySet<HomeSectionKind> = new Set([
  'road_help',
  'why_us',
  'safety',
  'how_it_works',
]);

function sortValue(entry: HomeSectionEntry): number {
  const sort = readNumber(entry.values.sort);
  return sort === null ? Number.MAX_SAFE_INTEGER : sort;
}

function sectionKind(entry: HomeSectionEntry): HomeSectionKind | null {
  const kind = readText(entry.values.kind);
  if (kind === null) return null;
  return (HOME_SECTION_KINDS as readonly string[]).includes(kind) ? (kind as HomeSectionKind) : null;
}

/** Услуги-позиции справочника: ветка (`parent_slug`) есть только у них, не у групп. */
export function servicesWithGroup(services: readonly ServiceEntry[]): readonly ServiceEntry[] {
  return services.filter((service) => readText(service.values.parent_slug) !== null);
}

/** Название города по публичному slug-у: в связях коллекций лежат именно они. */
export function cityNameBySlug(cities: readonly City[], publicSlug: string | null): string | null {
  if (publicSlug === null) return null;
  const city = cities.find((item) => publicCitySlug(item.slug) === publicSlug);
  return city === undefined ? null : city.name;
}

/** Название услуги по её slug; неизвестная ссылка даёт `null`, а не пустую строку. */
export function serviceNameBySlug(services: readonly ServiceEntry[], slug: string | null): string | null {
  if (slug === null) return null;
  const service = services.find((entry) => entry.slug === slug);
  if (service === undefined) return null;
  return readText(service.values.short_name) ?? readText(service.values.name) ?? service.title;
}

/** Вопросы с коротким ответом: остальные на главной показывать нечем. */
export function homeFaqItems(content: SiteContent): readonly FaqItem[] {
  const items: FaqItem[] = [];
  for (const entry of content.faq) {
    const answer = readText(entry.values.answer_short);
    if (answer === null) continue;
    items.push({ question: readText(entry.values.question) ?? entry.title, answer });
  }
  return items;
}

/**
 * Вопросы секции FAQ на главной: записи `faq-items` со слагом `index`, а пока
 * таких нет — вопросы коллекции `faq` с коротким ответом. Из этого же набора
 * собирается `FAQPage`, поэтому разметка и видимый аккордеон не расходятся.
 */
export function homeFaqGroups(content: SiteContent): readonly FaqGroup[] {
  return faqGroupsFor(content.faqItems, { slug: 'index' }, homeFaqItems(content).slice(0, 8));
}

/**
 * Порядок записей по списку slug-ов из `items`: сначала перечисленные,
 * затем остальные. Битые slug-и пропускаются — секция живёт на данных,
 * а не на разметке CMS.
 */
export function orderBySlugs<T>(
  slugs: readonly string[],
  entries: readonly T[],
  slugOf: (entry: T) => string,
): readonly T[] {
  if (slugs.length === 0) return entries;
  const bySlug = new Map(entries.map((entry) => [slugOf(entry), entry]));
  const ordered: T[] = [];
  const used = new Set<string>();
  for (const slug of slugs) {
    const entry = bySlug.get(slug);
    if (entry === undefined) continue;
    ordered.push(entry);
    used.add(slug);
  }
  for (const entry of entries) {
    const slug = slugOf(entry);
    if (!used.has(slug)) ordered.push(entry);
  }
  return ordered;
}

export interface HomeNumber {
  readonly value: number;
  readonly label: string;
}

/** Пункт списка из тела секции: «- **Заголовок.** текст» → заголовок и текст. */
export interface HomeListItem {
  readonly title: string | null;
  readonly text: string;
}

/** Пункты markdown-списка: тело секций «почему мы» и «безопасность». */
export function markdownBullets(source: string | null): readonly HomeListItem[] {
  const text = readText(source);
  if (text === null) return [];
  const items: HomeListItem[] = [];
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('- ')) continue;
    const body = trimmed.slice(2).trim();
    if (body === '') continue;
    const match = /^\*\*(.+?)\*\*\s*(.*)$/u.exec(body);
    if (match === null) {
      items.push({ title: null, text: body });
      continue;
    }
    items.push({ title: match[1] ?? null, text: (match[2] ?? '').trim() });
  }
  return items;
}

/** Шаги нумерованного списка («1. …») из тела секции «как заказать». */
export function markdownSteps(source: string | null): readonly string[] {
  const text = readText(source);
  if (text === null) return [];
  const steps: string[] = [];
  for (const line of text.split('\n')) {
    const match = /^\s*\d+[.)]\s+(.+)$/u.exec(line);
    if (match !== null) steps.push((match[1] ?? '').trim());
  }
  return steps;
}

/**
 * Цифры главной — только подсчёт опубликованных записей CMS. Никаких
 * «тысяч клиентов»: цифра либо считается из справочника, либо не выводится.
 */
export function homeNumbers(content: SiteContent): readonly HomeNumber[] {
  const numbers: HomeNumber[] = [
    { value: servicesWithGroup(content.services).length, label: 'услуг в справочнике' },
    { value: content.serviceCity.length, label: 'страниц «услуга в городе»' },
    { value: content.cities.length, label: 'городов в справочнике' },
    { value: content.fuelCards.length, label: 'карт и сетей в ценах на топливо' },
    { value: content.roads.length, label: 'трасс с разбором' },
    { value: homeFaqItems(content).length, label: 'вопросов с ответом' },
  ];
  return numbers.filter((item) => item.value > 0);
}

/** Чем заполняется секция: пустая коллекция — повод её не рендерить. */
function hasData(kind: HomeSectionKind, section: HomeSectionEntry, content: SiteContent): boolean {
  if (TEXT_KINDS.has(kind)) {
    return readText(section.values.body) !== null || readText(section.values.subtitle) !== null;
  }
  if (!DATA_KINDS.has(kind)) return true;
  switch (kind) {
    case 'services':
      return servicesWithGroup(content.services).length > 0;
    case 'map':
      return homeMapData(content.cities).points.length > 0;
    case 'cities':
      return content.cities.length > 0;
    case 'partners':
      return content.partners.length > 0;
    case 'cases':
      return content.cases.length > 0;
    case 'blog':
      return content.posts.length > 0;
    case 'reviews':
      return content.reviews.length > 0;
    case 'faq':
      return homeFaqGroups(content).length > 0;
    case 'numbers':
      return homeNumbers(content).length > 0;
    default:
      return true;
  }
}

/**
 * План главной: опубликованные секции по возрастанию `sort`, по одной на вид.
 * Секцию без `kind` и секцию без данных пропускаем.
 */
export function homeSectionPlan(content: SiteContent): readonly HomeSectionPlanItem[] {
  const entries = [...content.homeSections]
    .filter((entry) => readBoolean(entry.values.is_published) !== false)
    .sort((left, right) => sortValue(left) - sortValue(right) || left.title.localeCompare(right.title, 'ru'));

  const seen = new Set<HomeSectionKind>();
  const plan: HomeSectionPlanItem[] = [];
  for (const section of entries) {
    const kind = sectionKind(section);
    if (kind === null) {
      console.warn(`[site] секция «${section.slug}» без известного kind — пропуск`);
      continue;
    }
    if (seen.has(kind)) continue;
    if (!hasData(kind, section, content)) continue;
    seen.add(kind);
    plan.push({ kind, section });
  }
  return plan;
}
