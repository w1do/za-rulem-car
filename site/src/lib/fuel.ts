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
  | { readonly kind: 'brand'; readonly entry: FuelCardEntry };

export function resolveFuelPricePage(
  fuelTypes: readonly FuelTypeEntry[],
  fuelCards: readonly FuelCardEntry[],
  slug: string,
): FuelPricePage | null {
  const fuel = fuelTypes.find((entry) => entry.slug === slug);
  if (fuel !== undefined) return { kind: 'fuel', entry: fuel };

  const brand = fuelCards.find((entry) => entry.slug === slug && isFuelPriceBrandPageEnabled(entry));
  if (brand === undefined) return null;
  return { kind: 'brand', entry: brand };
}
