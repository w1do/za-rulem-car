/** Разбор полей HTML-форм SSR-страниц: пустые значения — `null`, чтобы не плодить «». */

export function formString(data: FormData, key: string): string | null {
  const value = data.get(key);
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

export function formNumber(data: FormData, key: string): number | null {
  const raw = formString(data, key);
  if (raw === null) return null;
  const parsed = Number(raw.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}

export function formBoolean(data: FormData, key: string): boolean {
  const value = data.get(key);
  return value === 'on' || value === '1' || value === 'true';
}

export function formNumberList(data: FormData, key: string): readonly number[] {
  return data
    .getAll(key)
    .map((value) => (typeof value === 'string' ? Number.parseInt(value, 10) : Number.NaN))
    .filter((value) => Number.isInteger(value));
}

/** Внутренний адрес для redirect: только путь сайта, без схемы и `//host`. */
export function safeNextPath(raw: string | null | undefined): string | null {
  if (raw === null || raw === undefined) return null;
  const value = raw.trim();
  if (!value.startsWith('/') || value.startsWith('//')) return null;
  if (value.includes('\\') || value.includes('\n') || value.includes('\r')) return null;
  return value;
}

/** Русский ввод цены: «1500», «1 500,50» → копейки. */
export function parsePriceMinor(raw: string | null): number | null {
  if (raw === null) return null;
  const normalized = raw.replace(/\s+/g, '').replace(',', '.');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}
