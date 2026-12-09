import { DEFAULT_CITY_SLUG } from './cities';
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

/**
 * Удалённые статьи старого блога → тематически близкий живой пост.
 * Ключ — slug старого адреса `/blog/{slug}`, значение — slug нового поста.
 */
const LEGACY_BLOG_POSTS: Readonly<Record<string, string>> = {
  'deficit-topliva-sochi-ai95-ai92': 'ocheredi-na-azs-kak-ne-poteryat-vremya',
  'deficit-topliva-sochi-chto-delat': 'chto-delat-esli-konchilsya-benzin-na-trasse',
  'dostavka-benzina-gde-nayti-toplivo': 'chto-delat-esli-konchilsya-benzin-na-trasse',
  'evakuator-tyumen-kak-vybrat': 'chto-delat-esli-konchilsya-benzin-na-trasse',
  'gde-benzin-tyumen-chat-voditeley': 'ocheredi-na-azs-kak-ne-poteryat-vremya',
  'gde-nayti-benzin-ocheredi-2026': 'ocheredi-na-azs-kak-ne-poteryat-vremya',
  'kak-pravilno-prikurit-avtomobil': 'pochemu-mashina-ne-zavoditsya-v-minus-30',
  'kak-vybrat-akkumulyator': 'kak-podgotovit-mashinu-k-morozam',
  'pochemu-ne-zavoditsya-avto-v-moroz': 'pochemu-mashina-ne-zavoditsya-v-minus-30',
  'pochemu-vazhna-vzaimovyruchka-na-doroge-tyumen': 'chto-delat-esli-konchilsya-benzin-na-trasse',
};

/** Удалённые страницы без городской привязки: точный старый адрес → живая страница. */
const LEGACY_PAGES: Readonly<Record<string, string>> = {
  '/chat-voditeley': '/chat',
  '/ochered-na-azs': '/queue',
  '/services/tehpomosch/otogrev-avto': `/${DEFAULT_CITY_SLUG}/services/tehpomosch/otogrev-avto`,
  '/podbor-avtomobiley-iz-vladivostoka': '/partners',
  '/podbor-kontraktnyh-zapchastey-iz-vladivostoka': '/partners/zapchasti-dlya-to',
  '/avtotovary/pokupka-avto/samye-krutye-tachki-v-mire.html': '/blog',
};

/** `/drivers/{city}/binzin/{name}` — профиль водителя старого сайта. */
const LEGACY_DRIVER_PROFILE = new RegExp(`^/drivers/(${SEGMENT})/binzin/${SEGMENT}$`);

/** `/{city}/about` — городская копия информационной страницы. */
const CITY_ABOUT = new RegExp(`^/(${SEGMENT})/about$`);

/** `/{city}/azs` — каталог АЗС без вида заправок. */
const CITY_AZS = new RegExp(`^/(${SEGMENT})/azs$`);

/** `/{city}/avtopomoshch` — городская копия хаба автопомощи. */
const CITY_AVTOPOMOSHCH = new RegExp(`^/(${SEGMENT})/avtopomoshch$`);

/** `/{city}/partners` — городская копия каталога партнёров. */
const CITY_PARTNERS = new RegExp(`^/(${SEGMENT})/partners$`);

/** `/route/{road}/{from}-{to}` — участок трассы. */
const ROUTE_SECTION = /^\/route\/([^/]+)\/[^/]+-[^/]+$/;

/**
 * Удалённая статья старого блога → slug живого поста. Финальный адрес статьи
 * зависит от рубрики в CMS, а middleware данных CMS не читает: 301 на рубричный
 * адрес отдаёт страница `/blog/{slug}`, поэтому переход остаётся одним шагом.
 */
export function legacyBlogPostTarget(segment: string): string | null {
  return LEGACY_BLOG_POSTS[segment] ?? null;
}

/**
 * Правила 301 со старого сайта (docs/seo/url-registry-full.csv): путь уже
 * без завершающего слэша, поэтому цепочки «слэш → перенос» не возникает.
 */
export function legacyRedirect(pathname: string): string | null {
  const page = LEGACY_PAGES[pathname];
  if (page !== undefined) return page;

  const section = ROUTE_SECTION.exec(pathname);
  if (section !== null) return `/route/${section[1] ?? ''}`;

  const about = CITY_ABOUT.exec(pathname);
  if (about !== null) return '/about';

  const azs = CITY_AZS.exec(pathname);
  if (azs !== null) return `/${azs[1] ?? ''}/azs/dorogie-zapravki`;

  const driver = LEGACY_DRIVER_PROFILE.exec(pathname);
  if (driver !== null) return `/${driver[1] ?? ''}/drivers`;

  const avtopomoshch = CITY_AVTOPOMOSHCH.exec(pathname);
  if (avtopomoshch !== null) return '/avtopomoshch';

  const partners = CITY_PARTNERS.exec(pathname);
  if (partners !== null) return '/partners';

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
