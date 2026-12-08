import { normalizePath } from './seo';

/**
 * Канонический вид адреса — без завершающего слэша (кроме `/`).
 * Возвращает путь редиректа с сохранением query или `null`, если адрес уже канонический.
 */
export function trailingSlashRedirect(url: URL): string | null {
  const { pathname, search } = url;
  if (pathname.length <= 1 || !pathname.endsWith('/')) return null;
  const trimmed = pathname.replace(/\/+$/, '');
  return `${trimmed === '' ? '/' : trimmed}${search}`;
}

const SEGMENT = '[^/]+';

/** `/{city}/about` — городская копия информационной страницы. */
const CITY_ABOUT = new RegExp(`^/(${SEGMENT})/about$`);

/** `/{city}/azs` — каталог АЗС без вида заправок. */
const CITY_AZS = new RegExp(`^/(${SEGMENT})/azs$`);

/** `/route/{road}/{from}-{to}` — участок трассы. */
const ROUTE_SECTION = /^\/route\/([^/]+)\/[^/]+-[^/]+$/;

/**
 * Правила 301 со старого сайта (docs/seo/url-registry-full.csv): путь уже
 * без завершающего слэша, поэтому цепочки «слэш → перенос» не возникает.
 */
export function legacyRedirect(pathname: string): string | null {
  const section = ROUTE_SECTION.exec(pathname);
  if (section !== null) return `/route/${section[1] ?? ''}`;

  const about = CITY_ABOUT.exec(pathname);
  if (about !== null) return '/about';

  const azs = CITY_AZS.exec(pathname);
  if (azs !== null) return `/${azs[1] ?? ''}/azs/dorogie-zapravki`;

  return null;
}

/** Путь без завершающих слэшей: база для сравнения с правилами переносов. */
function trimmedPath(pathname: string): string {
  if (pathname.length <= 1) return '/';
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

/**
 * Один 301 на канонический адрес с учётом переносов со старого сайта:
 * `/moscow/azs/` уходит сразу на `/moscow/azs/dorogie-zapravki`, без второго перехода.
 * `null` — адрес уже канонический.
 */
export function canonicalRedirect(url: URL): string | null {
  const path = trimmedPath(url.pathname);
  const legacy = legacyRedirect(path);
  const target = legacy ?? (path === url.pathname ? null : path);
  if (target === null) return null;
  return `${target}${url.search}`;
}

/**
 * Значение `Location` — путь на сайте: относительный (`/moscow`) или
 * абсолютный адрес на SITE_URL. Внутренний хост (`http://127.0.0.1:4394/moscow`)
 * сводится к пути, query и якорь сохраняются.
 */
export function redirectLocation(target: string, siteUrl: string): string {
  if (!/^(?:https?:\/\/|\/\/)/.test(target)) return target;
  const parsed = new URL(target, siteUrl);
  return `${normalizePath(parsed.pathname)}${parsed.search}${parsed.hash}`;
}
