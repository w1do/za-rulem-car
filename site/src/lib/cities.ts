/** Ошибка словаря городов: неизвестный CMS-slug нельзя превращать в URL догадкой. */
export class CitySlugError extends Error {
  readonly cmsSlug: string;

  constructor(cmsSlug: string) {
    super(
      `Неизвестный slug города «${cmsSlug}»: публичный адрес из него не строится — добавьте пару в CMS_CITY_SLUGS`,
    );
    this.name = 'CitySlugError';
    this.cmsSlug = cmsSlug;
  }
}

/** Ошибка обратного резолва: два CMS-slug-а дают один публичный адрес, выбор неоднозначен. */
export class CitySlugCollisionError extends Error {
  readonly publicSlug: string;
  readonly cmsSlugs: readonly string[];

  constructor(publicSlug: string, cmsSlugs: readonly string[]) {
    super(`Публичный адрес города «${publicSlug}» дают разные CMS-slug-и: ${cmsSlugs.join(', ')}`);
    this.name = 'CitySlugCollisionError';
    this.publicSlug = publicSlug;
    this.cmsSlugs = cmsSlugs;
  }
}

/**
 * Явные исключения к общему правилу публичного slug-а (docs/seo/content-plan.md §8).
 * Правило: CMS-slug с `_`→`-`. Здесь — города, где правило даёт не тот адрес:
 * `yekaterinburg` → `ekaterinburg` (в адресе нет «y»), транслитерации `artyom`,
 * `yessentuki`, `ozyorsk` и `velikiye_luki` → `velikie-luki`.
 * `zheleznogorsk_kurskaya` → `zheleznogorsk`: в CMS включён Железногорск Курской
 * области, а живая страница `/zheleznogorsk` — именно он (старый id 208
 * `zheleznogorsk`, Красноярский край, выключен).
 */
export const CMS_CITY_SLUGS: Readonly<Record<string, string>> = {
  yekaterinburg: 'ekaterinburg',
  artyom: 'artem',
  yessentuki: 'essentuki',
  velikiye_luki: 'velikie-luki',
  ozyorsk: 'ozersk',
  zheleznogorsk_kurskaya: 'zheleznogorsk',
};

/** Город по умолчанию для ссылок мега-меню: `default_city` CMS = yekaterinburg. */
export const DEFAULT_CITY_SLUG = 'ekaterinburg';

const PUBLIC_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Публичный slug города. Работает и для CMS-слага с подчёркиванием
 * (`saint_petersburg`), и для уже дефисного (`saint-petersburg`): оба дают
 * один и тот же адрес, поэтому форма в CMS адрес не ломает.
 */
export function publicCitySlug(cmsSlug: string): string {
  const exception = CMS_CITY_SLUGS[cmsSlug];
  if (exception !== undefined) return exception;
  const slug = cmsSlug.replace(/_/g, '-');
  if (!PUBLIC_SLUG_PATTERN.test(slug)) throw new CitySlugError(cmsSlug);
  return slug;
}

export function isPublicCitySlug(value: string): boolean {
  return PUBLIC_SLUG_PATTERN.test(value);
}

/**
 * Обратный резолв публичный → CMS по списку слагов CMS: одна и та же пара
 * должна приходить из одного CMS-slug-а. Если два CMS-slug-а схлопываются в
 * один адрес (`saint_petersburg` и `saint-petersburg` одновременно), это
 * ошибка, а не тихий выбор первого.
 */
export function citySlugIndex(cmsSlugs: readonly string[]): ReadonlyMap<string, string> {
  const index = new Map<string, string>();
  for (const cmsSlug of cmsSlugs) {
    const publicSlug = publicCitySlug(cmsSlug);
    const existing = index.get(publicSlug);
    if (existing !== undefined && existing !== cmsSlug) {
      throw new CitySlugCollisionError(publicSlug, [existing, cmsSlug]);
    }
    index.set(publicSlug, cmsSlug);
  }
  return index;
}

export function uniquePublicCitySlugs(cities: readonly { readonly slug: string }[]): readonly string[] {
  const seen = new Set<string>();
  const slugs: string[] = [];
  for (const city of cities) {
    const slug = publicCitySlug(city.slug);
    if (seen.has(slug)) continue;
    seen.add(slug);
    slugs.push(slug);
  }
  return slugs;
}

/** Крупнейшие города сайта по населению: перелинковка «в других городах» без ручных списков. */
export function largestCitySlugs(
  cities: readonly { readonly slug: string; readonly population?: number | null }[],
  limit: number,
): readonly string[] {
  const sorted = [...cities].sort((left, right) => (right.population ?? 0) - (left.population ?? 0));
  return uniquePublicCitySlugs(sorted).slice(0, Math.max(0, limit));
}
