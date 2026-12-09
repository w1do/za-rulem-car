/**
 * Двухтонный заголовок секции: строку из CMS режем по словам на две части.
 * Первая идёт приглушённой (`--color-muted` — контраст AA для крупного кегля),
 * вторая — тёмной. Слова те же, что в CMS: ничего не дописываем и не выдумываем,
 * поэтому заголовок остаётся одним `h2` и читается поисковиком целиком.
 */
export interface SectionHeading {
  /** Приглушённая часть; пустая строка, если в заголовке одно слово. */
  readonly lead: string;
  /** Тёмная часть — конец заголовка. */
  readonly tail: string;
}

export function splitSectionHeading(title: string | null): SectionHeading {
  const words = (title ?? '')
    .trim()
    .split(/\s+/)
    .filter((word) => word !== '');
  if (words.length < 2) return { lead: '', tail: words.join(' ') };
  const half = Math.ceil(words.length / 2);
  return { lead: words.slice(0, half).join(' '), tail: words.slice(half).join(' ') };
}
