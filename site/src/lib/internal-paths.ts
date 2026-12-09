/**
 * Внутренние адреса в текстах CMS: голый путь (`/moscow/services/tehpomosch`)
 * вместо markdown-ссылки. Один детектор на две проверки — контентную
 * (`check:cms`, `lib/integrity.ts`) и страховочное правило markdown-it
 * (`lib/markdown.ts`), — чтобы обе считали путём одно и то же.
 */

/** Начала адресов сайта, у которых нет города впереди. */
const STATIC_ROOTS: ReadonlySet<string> = new Set([
  'blog',
  'voprosy',
  'route',
  'goroda',
  'ceny-na-benzin',
  'toplivnye-karty',
  'partners',
  'cases',
  'drivers',
  'calculator',
  'contacts',
  'about',
  'privacy-policy',
  'terms',
  'testimonials',
  'pochemu-neobhodima-predoplata',
  'queue',
  'avtopomoshch',
  'azs',
  'chats',
  'chat',
  'request',
  'login',
  'account',
  'cabinet',
]);

/** Второй сегмент городского адреса: `/{city}/services`, `/{city}/ceny-na-benzin`, … */
const CITY_SECTIONS: ReadonlySet<string> = new Set([
  'services',
  'ceny-na-benzin',
  'azs',
  'queue',
  'calculator',
  'drivers',
  'chat-voditeley',
  'ochered-na-azs',
]);

/** Путь сайта в тексте: `/сегмент(/сегмент)*`, границы — пробел или пунктуация. */
const CANDIDATE = /(?<![A-Za-z0-9_/:.@-])\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*/g;

/** Хвостовая пунктуация предложения не входит в адрес. */
const TRAILING_PUNCTUATION = /[.,;:!?»”’)]+$/;

/**
 * Внутренний ли это адрес сайта: известный раздел без города, городской раздел
 * (`/{city}/services/…`) или сам город (`/moscow`, если список городов известен).
 * Внешние адреса отсекаются границей кандидата: в `https://example.ru/blog`
 * пути `/blog` не будет.
 */
export interface PathOptions {
  /** Публичные слаги городов: без них адрес `/{city}` от адреса `/etc` не отличить. */
  readonly citySlugs?: ReadonlySet<string>;
}

export function isInternalPath(path: string, options: PathOptions = {}): boolean {
  const segments = path.split('/').filter((segment) => segment !== '');
  if (segments.length === 0) return false;

  const [first, second] = segments;
  if (first === undefined) return false;
  if (STATIC_ROOTS.has(first)) return true;
  if (segments.length === 1) return options.citySlugs?.has(first) === true;
  if (second !== undefined && CITY_SECTIONS.has(second)) return true;
  return false;
}

/** Текст без кода и без адресов уже оформленных markdown-ссылок. */
function withoutLinksAndCode(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/!?\[[^\]\n]*\]\([^)\n]*\)/g, ' ')
    .replace(/<https?:\/\/[^>\s]+>/g, ' ');
}

/** Голые внутренние пути текста в порядке появления, без повторов. */
export function findBareInternalPaths(text: string, options: PathOptions = {}): readonly string[] {
  const found = new Set<string>();
  for (const match of withoutLinksAndCode(text).matchAll(CANDIDATE)) {
    const path = match[0].replace(TRAILING_PUNCTUATION, '');
    if (isInternalPath(path, options)) found.add(path);
  }
  return [...found];
}
