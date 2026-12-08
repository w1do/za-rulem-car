import type { FuelCardEntry, FuelTypeEntry } from './cms/collections';
import { readBoolean } from './cms/values';

/**
 * Роутер `/{city}/ceny-na-benzin/{slug}`: сначала марка топлива, затем бренд АЗС
 * (docs/seo/site-structure.md §9). Страница бренда — только у сети с включёнными ценами.
 */

export function isFuelPriceBrandPageEnabled(card: FuelCardEntry): boolean {
  return card.values.kind === 'station' && readBoolean(card.values.price_page_enabled) !== false;
}

export type FuelPricePage =
  | { readonly kind: 'fuel'; readonly entry: FuelTypeEntry }
  | { readonly kind: 'brand'; readonly entry: FuelCardEntry; readonly pricePageEnabled: boolean };

/**
 * Бренд в городе: страница отдаётся для любого опубликованного бренда.
 * `price_page_enabled=false` не делает адрес 404 — страница показывает
 * заглушку «цены собираем» и уходит в `noindex`.
 */
export function resolveFuelPricePage(
  fuelTypes: readonly FuelTypeEntry[],
  fuelCards: readonly FuelCardEntry[],
  slug: string,
): FuelPricePage | null {
  const fuel = fuelTypes.find((entry) => entry.slug === slug);
  if (fuel !== undefined) return { kind: 'fuel', entry: fuel };

  const brand = fuelCards.find((entry) => entry.slug === slug);
  if (brand === undefined) return null;
  return { kind: 'brand', entry: brand, pricePageEnabled: isFuelPriceBrandPageEnabled(brand) };
}

/** `/ceny-na-benzin/{brand}`: бренд по городам, без привязки к городу. */
export function resolveFuelBrandLanding(
  fuelCards: readonly FuelCardEntry[],
  slug: string,
): FuelCardEntry | null {
  return fuelCards.find((entry) => entry.slug === slug) ?? null;
}
