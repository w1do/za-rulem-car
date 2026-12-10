/**
 * Типизированные блоки SEO-текста. Тип блока — единственный источник вёрстки:
 * markdown не парсим, поэтому разметка страницы остаётся под контролем, а текст
 * можно принести из пропсов, из записи CMS или собрать в `.astro` вручную.
 */

export interface SeoHeadingBlock {
  readonly type: 'heading';
  readonly text: string;
  readonly level: 2 | 3;
}

export interface SeoParagraphBlock {
  readonly type: 'paragraph';
  readonly text: string;
  /** Первый абзац-лид: крупнее и темнее остальных. */
  readonly lead: boolean;
}

export interface SeoListBlock {
  readonly type: 'list';
  readonly items: readonly string[];
  readonly ordered: boolean;
}

export interface SeoCalloutBlock {
  readonly type: 'callout';
  readonly text: string;
  readonly title: string | null;
  readonly tone: 'accent' | 'neutral';
}

export type SeoTextBlock = SeoHeadingBlock | SeoParagraphBlock | SeoListBlock | SeoCalloutBlock;

const BLOCK_TYPES = ['heading', 'paragraph', 'list', 'callout'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

function readStringList(value: unknown): readonly string[] {
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split('\n') : [];
  return raw
    .map((item) => readString(item))
    .filter((item): item is string => item !== null);
}

/** Массив блоков из пропса, JSON-строки CMS или записи `{ values: { blocks } }`. */
function readBlockList(input: unknown): unknown[] | null {
  if (Array.isArray(input)) return input;
  if (typeof input === 'string') {
    try {
      const parsed: unknown = JSON.parse(input);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  if (isRecord(input)) {
    if (Array.isArray(input['blocks'])) return input['blocks'];
    if (typeof input['blocks'] === 'string') return readBlockList(input['blocks']);
    const values = input['values'];
    if (isRecord(values)) {
      if (Array.isArray(values['blocks'])) return values['blocks'];
      if (typeof values['blocks'] === 'string') return readBlockList(values['blocks']);
    }
  }
  return null;
}

function readBlock(raw: unknown, index: number): SeoTextBlock | null {
  if (!isRecord(raw)) {
    console.warn(`[site] SEO-текст: блок ${index} не объект — пропуск`);
    return null;
  }
  const type = readString(raw['type']);
  if (type === null || !(BLOCK_TYPES as readonly string[]).includes(type)) {
    console.warn(`[site] SEO-текст: неизвестный тип блока «${String(raw['type'])}» — пропуск`);
    return null;
  }

  if (type === 'heading') {
    const text = readString(raw['text']);
    if (text === null) return null;
    return { type: 'heading', text, level: raw['level'] === 3 ? 3 : 2 };
  }

  if (type === 'paragraph') {
    const text = readString(raw['text']);
    if (text === null) return null;
    return { type: 'paragraph', text, lead: raw['lead'] === true };
  }

  if (type === 'list') {
    const items = readStringList(raw['items']);
    if (items.length === 0) return null;
    return { type: 'list', items, ordered: raw['ordered'] === true };
  }

  const text = readString(raw['text']);
  if (text === null) return null;
  return {
    type: 'callout',
    text,
    title: readString(raw['title']),
    tone: raw['tone'] === 'neutral' ? 'neutral' : 'accent',
  };
}

/**
 * Нормализация блоков: неподдерживаемый тип пропускается с предупреждением,
 * остальной текст рендерится без ошибок.
 */
export function parseSeoBlocks(input: unknown): readonly SeoTextBlock[] {
  const list = readBlockList(input);
  if (list === null) {
    if (input !== null && input !== undefined) {
      console.warn('[site] SEO-текст: блоки не найдены — текст не выводится');
    }
    return [];
  }
  const blocks: SeoTextBlock[] = [];
  for (const [index, raw] of list.entries()) {
    const block = readBlock(raw, index);
    if (block !== null) blocks.push(block);
  }
  return blocks;
}
