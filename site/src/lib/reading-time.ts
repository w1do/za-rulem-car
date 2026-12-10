/**
 * Время чтения поста: 180 слов в минуту, минимум одна минута. Считается по
 * markdown-исходнику из CMS, поэтому разметка (код, ссылки, теги, маркеры
 * списков и заголовков) из текста вырезается — иначе `#` и `](` попадали бы в
 * счёт как «слова».
 */

const WORDS_PER_MINUTE = 180;

/** Слово — последовательность букв и цифр: кириллица, латиница и числа в счёте. */
const WORD_PATTERN = /[\p{L}\p{N}]+/gu;

const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})/;

/** Код-фенсы вырезаются построчно: внутри них «слова» — это код, а не текст. */
function dropFencedCode(source: string): string {
  const lines: string[] = [];
  let fence: string | null = null;

  for (const line of source.split('\n')) {
    const marker = FENCE_OPEN.exec(line)?.[1] ?? null;
    if (fence === null) {
      if (marker === null) {
        lines.push(line);
      } else {
        fence = marker;
      }
      continue;
    }
    if (marker !== null && marker[0] === fence[0] && marker.length >= fence.length) {
      fence = null;
    }
  }

  return lines.join('\n');
}

/** Markdown → голый текст: ссылки отдают подпись, код и теги уходят целиком. */
function plainText(source: string): string {
  return dropFencedCode(source)
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>\n]+>/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, ' ')
    .replace(/^\s{0,3}>\s?/gm, ' ')
    .replace(/^\s{0,3}(?:[-*+]|\d+[.)])\s+/gm, ' ')
    .replace(/^\s{0,3}(?:[-*_])(?:\s*[-*_]){2,}\s*$/gm, ' ')
    .replace(/[*_~]{1,3}/g, '');
}

/** Слов в тексте поста: буквы и цифры любых алфавитов, знаки препинания не в счёт. */
export function wordCount(markdown: string): number {
  return plainText(markdown).match(WORD_PATTERN)?.length ?? 0;
}

/** Целые минуты чтения: округление вверх, пустой текст — одна минута. */
export function readingTime(markdown: string): number {
  return Math.max(1, Math.ceil(wordCount(markdown) / WORDS_PER_MINUTE));
}

/**
 * Подпись к времени чтения: «5 мин чтения». Единица везде одна — «мин»,
 * поэтому склонять нечего: 1, 2 и 12 минут читаются одинаково коротко.
 */
export function formatReadingTime(minutes: number): string {
  const value = Number.isFinite(minutes) ? Math.max(1, Math.trunc(minutes)) : 1;
  return `${value} мин чтения`;
}
