import type { ImageValue, MoneyValue } from './types';

/**
 * Поле записи приходит нормализованным (`values`) или сырым (`values_raw`):
 * деньги — объектом или числом, картинка — объектом медиа или её номером.
 * Хелперы сводят оба вида к одному значению, чтобы компоненты не знали о разнице.
 */

export function readText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

export function readNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function readBoolean(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes'].includes(normalized)) return true;
    if (['false', '0', 'no'].includes(normalized)) return false;
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Сумма в минорных единицах (копейках): `{amount_minor}` или число. */
export function readMoneyMinor(value: unknown): number | null {
  if (isRecord(value)) {
    const amount = value['amount_minor'];
    return readNumber(amount);
  }
  return readNumber(value);
}

export function readMedia(value: unknown): ImageValue | null {
  if (isRecord(value)) {
    const id = readNumber(value['id']);
    const url = readText(value['url']);
    if (id === null || url === null) return null;
    const alt = readText(value['alt']);
    return { id, url, alt };
  }
  return null;
}

export function readMediaList(value: unknown): readonly ImageValue[] {
  if (!Array.isArray(value)) return [];
  const items: ImageValue[] = [];
  for (const item of value) {
    const media = readMedia(item);
    if (media !== null) items.push(media);
  }
  return items;
}

/** Список slug-ов в text-поле: «a, b,c» → ['a','b','c']. */
export function readSlugList(value: unknown): readonly string[] {
  const raw = readText(value);
  if (raw === null) return [];
  const seen = new Set<string>();
  const slugs: string[] = [];
  for (const part of raw.split(',')) {
    const slug = part.trim();
    if (slug === '' || seen.has(slug)) continue;
    seen.add(slug);
    slugs.push(slug);
  }
  return slugs;
}

export function readMoney(value: unknown): MoneyValue | null {
  const amountMinor = readMoneyMinor(value);
  if (amountMinor === null) return null;
  if (isRecord(value)) {
    const currency = readText(value['currency']);
    return { amount_minor: amountMinor, currency: currency ?? 'RUB' };
  }
  return { amount_minor: amountMinor, currency: 'RUB' };
}
