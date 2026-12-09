import { publicCitySlug, CitySlugError } from './cities';
import { SERVICE_GROUPS } from './cms/collections';
import type {
  CaseEntry,
  FaqEntry,
  FuelCardEntry,
  HomeSectionEntry,
  PartnerEntry,
  ReviewEntry,
  RoadEntry,
  ServiceCityEntry,
  ServiceEntry,
} from './cms/collections';
import { readSlugList, readText } from './cms/values';
import type { Category, City, Page, Post } from './cms/types';
import { isTrassyPost } from './blog';
import { findBareInternalPaths } from './internal-paths';

export interface IntegrityData {
  readonly services: readonly ServiceEntry[];
  readonly serviceCity: readonly ServiceCityEntry[];
  readonly fuelCards: readonly FuelCardEntry[];
  readonly roads: readonly RoadEntry[];
  readonly partners: readonly PartnerEntry[];
  readonly faq: readonly FaqEntry[];
  readonly cases: readonly CaseEntry[];
  readonly reviews: readonly ReviewEntry[];
  readonly homeSections: readonly HomeSectionEntry[];
  readonly cities: readonly City[];
  readonly posts: readonly Post[];
  /** Информационные страницы CMS; списка публичный API не даёт — читаются по известным слагам. */
  readonly pages?: readonly Page[];
}

export interface BrokenLink {
  readonly source: string;
  readonly field: string;
  readonly target: string;
  readonly reason: string;
}

interface SlugIndex {
  readonly cities: ReadonlySet<string>;
  readonly services: ReadonlySet<string>;
  readonly partners: ReadonlySet<string>;
  readonly faq: ReadonlySet<string>;
  readonly fuelCards: ReadonlySet<string>;
  readonly reviews: ReadonlySet<string>;
  readonly cases: ReadonlySet<string>;
  readonly posts: ReadonlySet<string>;
}

function citySlugSet(cities: readonly City[]): ReadonlySet<string> {
  const slugs = new Set<string>();
  for (const city of cities) {
    try {
      slugs.add(publicCitySlug(city.slug));
    } catch (error) {
      if (!(error instanceof CitySlugError)) throw error;
    }
  }
  return slugs;
}

function indexOf(data: IntegrityData): SlugIndex {
  const slugs = (entries: readonly { readonly slug: string }[]): ReadonlySet<string> =>
    new Set(entries.map((entry) => entry.slug));
  return {
    cities: citySlugSet(data.cities),
    services: slugs(data.services),
    partners: slugs(data.partners),
    faq: slugs(data.faq),
    fuelCards: slugs(data.fuelCards),
    reviews: slugs(data.reviews),
    cases: slugs(data.cases),
    posts: slugs(data.posts),
  };
}

function checkRefs(
  broken: BrokenLink[],
  source: string,
  field: string,
  refs: readonly string[],
  target: ReadonlySet<string>,
  targetName: string,
): void {
  for (const ref of refs) {
    if (target.has(ref)) continue;
    const reason = ref.includes('_')
      ? `slug с подчёркиванием: в связях ${targetName} хранится публичный slug сайта`
      : `нет записи «${ref}» в ${targetName}`;
    broken.push({ source, field, target: ref, reason });
  }
}

/** Битые text-slug связи коллекций (docs/seo/content-plan.md §1). */
export function collectBrokenLinks(data: IntegrityData): readonly BrokenLink[] {
  const index = indexOf(data);
  const broken: BrokenLink[] = [];

  for (const service of data.services) {
    const source = `services/${service.slug}`;
    checkRefs(broken, source, 'faq_refs', readSlugList(service.values.faq_refs), index.faq, 'faq');
    checkRefs(broken, source, 'related_articles', readSlugList(service.values.related_articles), index.posts, 'блог');
    const parentSlug = readText(service.values.parent_slug);
    if (parentSlug !== null && !SERVICE_GROUPS.some((group) => group === parentSlug)) {
      broken.push({
        source,
        field: 'parent_slug',
        target: parentSlug,
        reason: `ветка услуги должна быть одной из: ${SERVICE_GROUPS.join(', ')}`,
      });
    }
  }

  for (const entry of data.serviceCity) {
    const source = `service-city/${entry.slug}`;
    checkRefs(broken, source, 'service', readSlugList(entry.values.service), index.services, 'services');
    checkRefs(broken, source, 'city', readSlugList(entry.values.city), index.cities, 'города');
    checkRefs(broken, source, 'faq', readSlugList(entry.values.faq), index.faq, 'faq');
    checkRefs(broken, source, 'related_cities', readSlugList(entry.values.related_cities), index.cities, 'города');
  }

  for (const card of data.fuelCards) {
    checkRefs(broken, `fuel-cards/${card.slug}`, 'partner', readSlugList(card.values.partner), index.partners, 'partners');
  }

  for (const road of data.roads) {
    const source = `roads/${road.slug}`;
    checkRefs(broken, source, 'regions', readSlugList(road.values.regions), index.cities, 'города');
    checkRefs(broken, source, 'azs_list', readSlugList(road.values.azs_list), index.fuelCards, 'fuel-cards');
  }

  for (const partner of data.partners) {
    const source = `partners/${partner.slug}`;
    checkRefs(broken, source, 'cities', readSlugList(partner.values.cities), index.cities, 'города');
    checkRefs(broken, source, 'services', readSlugList(partner.values.services), index.services, 'services');
  }

  for (const question of data.faq) {
    const source = `faq/${question.slug}`;
    checkRefs(broken, source, 'cities', readSlugList(question.values.cities), index.cities, 'города');
    checkRefs(broken, source, 'services', readSlugList(question.values.services), index.services, 'services');
  }

  for (const item of data.cases) {
    const source = `cases/${item.slug}`;
    checkRefs(broken, source, 'city', readSlugList(item.values.city), index.cities, 'города');
    checkRefs(broken, source, 'service', readSlugList(item.values.service), index.services, 'services');
    checkRefs(broken, source, 'review', readSlugList(item.values.review), index.reviews, 'reviews');
  }

  for (const review of data.reviews) {
    const source = `reviews/${review.slug}`;
    checkRefs(broken, source, 'city', readSlugList(review.values.city), index.cities, 'города');
    checkRefs(broken, source, 'service', readSlugList(review.values.service), index.services, 'services');
  }

  for (const section of data.homeSections) {
    const source = `home-sections/${section.slug}`;
    const items = readSlugList(section.values.items);
    switch (readText(section.values.kind)) {
      case 'services':
        checkRefs(broken, source, 'items', items, index.services, 'services');
        break;
      case 'cities':
        checkRefs(broken, source, 'items', items, index.cities, 'города');
        break;
      case 'partners':
        checkRefs(broken, source, 'items', items, index.partners, 'partners');
        break;
      case 'cases':
        checkRefs(broken, source, 'items', items, index.cases, 'cases');
        break;
      case 'blog':
        checkRefs(broken, source, 'items', items, index.posts, 'блог');
        break;
      default:
        break;
    }
  }

  return broken;
}

export function formatBrokenLinks(broken: readonly BrokenLink[]): string {
  return broken
    .map((link) => `  ${link.source}.${link.field} → ${link.target}: ${link.reason}`)
    .join('\n');
}

/** Внутренний адрес в тексте, оформленный не ссылкой, а голым путём. */
export interface BarePath {
  readonly source: string;
  readonly field: string;
  readonly target: string;
}

interface ContentText {
  readonly source: string;
  readonly field: string;
  readonly text: string;
}

/** Тексты CMS, где внутренние адреса обязаны быть markdown-ссылками. */
function contentTexts(data: IntegrityData): readonly ContentText[] {
  const texts: ContentText[] = [];

  for (const question of data.faq) {
    const answer = [question.values.answer, question.values.answer_short].filter(readText).join('\n');
    texts.push({ source: `faq/${question.slug}`, field: 'answer', text: answer });
  }

  for (const page of data.pages ?? []) {
    texts.push({ source: `pages/${page.slug}`, field: 'body', text: page.body ?? '' });
  }

  for (const post of data.posts) {
    texts.push({ source: `posts/${post.slug}`, field: 'body', text: post.body ?? '' });
    for (const block of post.blocks) {
      texts.push({ source: `posts/${post.slug}`, field: `blocks/${block.id}`, text: block.markdown });
    }
  }

  return texts.filter((item) => item.text !== '');
}

/**
 * Голые внутренние пути в текстах CMS: адрес сайта в тексте, но не в
 * markdown-ссылке (`[анкор](/путь)`) — ошибка контента, а не рендера.
 */
export function collectBarePaths(data: IntegrityData): readonly BarePath[] {
  const citySlugs = citySlugSet(data.cities);
  const bare: BarePath[] = [];

  for (const item of contentTexts(data)) {
    for (const path of findBareInternalPaths(item.text, { citySlugs })) {
      bare.push({ source: item.source, field: item.field, target: path });
    }
  }

  return bare;
}

export function formatBarePaths(bare: readonly BarePath[]): string {
  return bare.map((item) => `  ${item.source}.${item.field} → ${item.target}`).join('\n');
}

/**
 * Слаг поста рубрики `trassy` совпадает со слагом трассы: `/blog/trassy/{x}`
 * отдаёт страницу трассы, и пост на этом адресе не откроется.
 */
export function collectTrassyRoadCollisions(
  posts: readonly Post[],
  roads: readonly RoadEntry[],
  categories: readonly Category[],
): readonly BrokenLink[] {
  const roadSlugs = new Set(roads.map((road) => road.slug));
  const collisions: BrokenLink[] = [];

  for (const post of posts) {
    if (!isTrassyPost(post, categories)) continue;
    if (!roadSlugs.has(post.slug)) continue;
    collisions.push({
      source: `posts/${post.slug}`,
      field: 'slug',
      target: post.slug,
      reason: 'слаг поста рубрики trassy совпадает со слагом трассы — адрес /blog/trassy/{road} занят страницей трассы',
    });
  }

  return collisions;
}
