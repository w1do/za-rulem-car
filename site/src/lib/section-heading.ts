/**
 * Двухтонный заголовок секции: строку из CMS режем на строки, первая идёт
 * приглушённой (`--color-muted` — контраст AA для крупного кегля), остальные —
 * цветом основного текста. Текст остаётся текстом из CMS: строки — это слова
 * заголовка в исходном порядке, поэтому ничего не дописываем и не выдумываем,
 * заголовок остаётся одним `h2` и читается поисковиком целиком.
 */

/** Как выбирать границы строк, если готового знака препинания в заголовке нет. */
export type SectionHeadingBalance =
  /** Поровну слов: короткие заголовки секций группы 10. */
  | 'words'
  /** Граница ближе к половине строки: две ровные по длине строки услуг. */
  | 'half'
  /** Строки набираются до средней длины: 2–3 строки процесса. */
  | 'width';

export interface SectionHeadingOptions {
  /** Сколько строк максимум, по умолчанию 2. */
  readonly maxLines?: number;
  /** Считать двоеточие или тире готовой границей строк. */
  readonly breakOnMark?: boolean;
  /** Способ деления по словам, по умолчанию `width`. */
  readonly balance?: SectionHeadingBalance;
}

/** Знак, после которого заголовок естественно ломается: «Услуги: техпомощь». */
const MARK = /^(.{1,80}?[:—–])\s+(.+)$/u;

/**
 * Строки заголовка: слова исходной строки, разделённые пробелом. Пустой
 * заголовок даёт пустой список, однострочный — одну строку.
 */
export function splitSectionHeading(
  title: string | null,
  options: SectionHeadingOptions = {},
): readonly string[] {
  const { maxLines = 2, breakOnMark = false, balance = 'width' } = options;
  const clean = (title ?? '').trim().replace(/\s+/gu, ' ');
  if (clean === '') return [];
  if (maxLines < 2) return [clean];

  if (breakOnMark) {
    const marked = MARK.exec(clean);
    const head = marked?.[1];
    const tail = marked?.[2];
    if (head !== undefined && tail !== undefined) return [head, tail];
  }

  const words = clean.split(' ');
  if (words.length < 2) return [clean];
  if (balance === 'words') return byWordCount(words, maxLines);
  if (balance === 'half') {
    const split = nearestHalf(words);
    return [words.slice(0, split).join(' '), words.slice(split).join(' ')];
  }
  return byWidth(clean, words, Math.min(maxLines, words.length));
}

/** Поровну слов в строке; последняя забирает остаток. */
function byWordCount(words: readonly string[], maxLines: number): readonly string[] {
  const lines = Math.min(maxLines, words.length);
  const perLine = Math.ceil(words.length / lines);
  const result: string[] = [];
  for (let start = 0; start < words.length; start += perLine) {
    result.push(words.slice(start, start + perLine).join(' '));
  }
  return result;
}

/** Номер слова, после которого строки самые ровные по длине. */
function nearestHalf(words: readonly string[]): number {
  let best = 1;
  let bestDelta = Number.POSITIVE_INFINITY;
  for (let index = 1; index < words.length; index += 1) {
    const head = words.slice(0, index).join(' ').length;
    const tail = words.slice(index).join(' ').length;
    const delta = Math.abs(head - tail);
    if (delta < bestDelta) {
      bestDelta = delta;
      best = index;
    }
  }
  return best;
}

/** Строки набираем до средней длины, чтобы столбик был ровным при любом заголовке. */
function byWidth(text: string, words: readonly string[], lineCount: number): readonly string[] {
  const target = Math.ceil(text.length / lineCount);
  const lines: string[] = [];
  let current: string[] = [];
  let length = 0;

  for (const word of words) {
    const grown = current.length === 0 ? word.length : length + word.length + 1;
    if (current.length > 0 && grown > target && lines.length < lineCount - 1) {
      lines.push(current.join(' '));
      current = [word];
      length = word.length;
      continue;
    }
    current.push(word);
    length = grown;
  }
  lines.push(current.join(' '));

  return lines;
}
