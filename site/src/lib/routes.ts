/**
 * Реестр шаблонов URL сайта (docs/seo/site-structure.md §2–§3).
 * Единственный источник адресов для ссылок, меню, крошек и sitemap:
 * руками пути не собираются, чтобы каноническая форма не разъезжалась.
 */

/** Ошибка построения адреса: сегмент не похож на публичный slug. */
export class RouteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RouteError';
  }
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slug(value: string, kind: string): string {
  if (!SLUG_PATTERN.test(value)) {
    throw new RouteError(`Недопустимый slug ${kind}: «${value}»`);
  }
  return value;
}

function citySegment(city: string): string {
  if (city.includes('_')) {
    throw new RouteError(`CMS-slug города «${city}» нельзя ставить в URL — используйте publicCitySlug()`);
  }
  return slug(city, 'города');
}

export function home(): string {
  return '/';
}

export function goroda(): string {
  return '/goroda';
}

export function city(citySlug: string): string {
  return `/${citySegment(citySlug)}`;
}

export function cityServices(citySlug: string): string {
  return `${city(citySlug)}/services`;
}

export function cityServicesGroup(citySlug: string, group: string): string {
  return `${cityServices(citySlug)}/${slug(group, 'ветки услуг')}`;
}

/** `/{city}/services/{group}/{service}` — сателлит «услуга × город». */
export function serviceInCity(citySlug: string, group: string, service: string): string {
  return `${cityServicesGroup(citySlug, group)}/${slug(service, 'услуги')}`;
}

export function cityFuelPrices(citySlug: string): string {
  return `${city(citySlug)}/ceny-na-benzin`;
}

/** `/{city}/ceny-na-benzin/{fuel}` — марка топлива или бренд АЗС. */
export function fuelPrices(citySlug: string, fuel: string): string {
  return `${cityFuelPrices(citySlug)}/${slug(fuel, 'топлива')}`;
}

export function cenyNaBenzin(): string {
  return '/ceny-na-benzin';
}

/** `/ceny-na-benzin/{brand}` — цены сети АЗС по городам России. */
export function cenyNaBenzinBrand(brand: string): string {
  return `${cenyNaBenzin()}/${slug(brand, 'бренда')}`;
}

export function cityAzs(citySlug: string): string {
  return `${city(citySlug)}/azs`;
}

export function cityQueues(citySlug: string): string {
  return `${city(citySlug)}/ochered-na-azs`;
}

export function chatVoditeley(citySlug: string): string {
  return `${city(citySlug)}/chat-voditeley`;
}

/** `/{city}/chat-voditeley/{fuel}` — городской чат по марке топлива. */
export function chatVoditeleyFuel(citySlug: string, fuel: string): string {
  return `${chatVoditeley(citySlug)}/${slug(fuel, 'топлива')}`;
}

/** `/{city}/azs/{kind}` — дешёвые или дорогие заправки города. */
export function cityAzsKind(citySlug: string, kind: string): string {
  return `${cityAzs(citySlug)}/${slug(kind, 'вида АЗС')}`;
}

export function azs(): string {
  return '/azs';
}

export function chats(): string {
  return '/chats';
}

export function chat(): string {
  return '/chat';
}

/** `/{city}/queue` — городской вариант очереди; canonical ведёт на `/queue`. */
export function queueCity(citySlug: string): string {
  return `${city(citySlug)}/queue`;
}

/** `/{city}/calculator` — городской вариант калькулятора; canonical ведёт на `/calculator`. */
export function calculatorCity(citySlug: string): string {
  return `${city(citySlug)}/calculator`;
}

export function avtopomoshch(): string {
  return '/avtopomoshch';
}

export function queue(): string {
  return '/queue';
}

export function toplivnyeKarty(): string {
  return '/toplivnye-karty';
}

export function fuelCard(brand: string): string {
  return `${toplivnyeKarty()}/${slug(brand, 'бренда')}`;
}

export function routeHub(): string {
  return '/route';
}

/** `/route/{road}` — помощь на трассе. */
export function route(road: string): string {
  return `${routeHub()}/${slug(road, 'трассы')}`;
}

export function blog(): string {
  return '/blog';
}

/** Сегмент раздела трасс в блоге: `trassy` — не рубрика-листинг, а страницы трасс. */
export const TRASSY_ROUTE_SEGMENT = 'trassy';

/** `/blog/{slug}` — статья; исключение `trassy` живёт в `blogRoad`. */
export function blogPost(postSlug: string): string {
  const value = slug(postSlug, 'статьи');
  if (value === TRASSY_ROUTE_SEGMENT) {
    throw new RouteError('Статья «trassy» — не страница блога: используйте blogRoad(road)');
  }
  return `${blog()}/${value}`;
}

/** `/blog/{category}` — листинг рубрики блога. */
export function blogCategory(categorySlug: string): string {
  return `${blog()}/${slug(categorySlug, 'рубрики блога')}`;
}

/**
 * `/blog/{category}/{slug}` — статья под своей рубрикой. Рубрика `trassy`
 * живёт на страницах трасс, поэтому адрес отсюда не строится.
 */
export function blogCategoryPost(categorySlug: string, postSlug: string): string {
  const category = slug(categorySlug, 'рубрики блога');
  if (category === TRASSY_ROUTE_SEGMENT) {
    throw new RouteError('Рубрика «trassy» живёт на страницах трасс: используйте blogRoad(road)');
  }
  const post = slug(postSlug, 'статьи');
  if (post === TRASSY_ROUTE_SEGMENT) {
    throw new RouteError('Статья «trassy» — не страница блога: используйте blogRoad(road)');
  }
  return `${blogCategory(category)}/${post}`;
}

/** `/blog/trassy/{road}` — наличие топлива на трассе. */
export function blogRoad(road: string): string {
  return `${blog()}/${TRASSY_ROUTE_SEGMENT}/${slug(road, 'трассы')}`;
}

export function voprosy(): string {
  return '/voprosy';
}

export function voprosyEntry(entrySlug: string): string {
  return `${voprosy()}/${slug(entrySlug, 'вопроса')}`;
}

export function partners(): string {
  return '/partners';
}

export function partner(partnerSlug: string): string {
  return `${partners()}/${slug(partnerSlug, 'партнёра')}`;
}

export function cases(): string {
  return '/cases';
}

export function caseEntry(caseSlug: string): string {
  return `${cases()}/${slug(caseSlug, 'кейса')}`;
}

export function drivers(): string {
  return '/drivers';
}

/** `/drivers/{id}` — карточка исполнителя из нашего каталога. */
export function driver(executorId: number): string {
  if (!Number.isInteger(executorId) || executorId <= 0) {
    throw new RouteError(`Недопустимый id исполнителя: «${String(executorId)}»`);
  }
  return `${drivers()}/${String(executorId)}`;
}

/** `/{city}/drivers` — каталог исполнителей города (закрывает старые URL). */
export function cityDrivers(citySlug: string): string {
  return `${city(citySlug)}/drivers`;
}

/** `/request` — форма заявки на доставку топлива или техпомощь. */
export function request(): string {
  return '/request';
}

export function login(): string {
  return '/login';
}

export function account(): string {
  return '/account';
}

export function cabinet(): string {
  return '/cabinet';
}

export function driverInCity(citySlug: string, fuel: string, name: string): string {
  return `${drivers()}/${citySegment(citySlug)}/${slug(fuel, 'топлива')}/${slug(name, 'исполнителя')}`;
}

export function calculator(): string {
  return '/calculator';
}

export function contacts(): string {
  return '/contacts';
}

/** Информационная страница CMS: `/about`, `/privacy-policy`, … — адрес равен её слагу. */
export function cmsPage(pageSlug: string): string {
  return `/${slug(pageSlug, 'страницы')}`;
}

/**
 * Городской вариант страницы, у которого canonical ведёт на общий хаб:
 * `/{city}/queue` → `/queue`, `/{city}/calculator` → `/calculator`.
 */
export type CityAliasPage = 'queue' | 'calculator';

export interface CityAlias {
  readonly path: string;
  readonly canonical: string;
}

export function cityAlias(citySlug: string, page: CityAliasPage): CityAlias {
  return page === 'queue'
    ? { path: queueCity(citySlug), canonical: queue() }
    : { path: calculatorCity(citySlug), canonical: calculator() };
}

/** Марки топлива городского чата (`/{city}/chat-voditeley/{fuel}`), как на живом сайте. */
export interface ChatFuel {
  readonly slug: string;
  readonly label: string;
}

export const CHAT_FUELS: readonly ChatFuel[] = [
  { slug: 'ai92', label: 'АИ-92' },
  { slug: 'ai95', label: 'АИ-95' },
  { slug: 'ai100', label: 'АИ-100' },
  { slug: 'dt', label: 'ДТ' },
];

/** Виды страниц АЗС (`/{city}/azs/{kind}`): рейтинги дорогих и дешёвых заправок. */
export interface AzsKind {
  readonly slug: string;
  readonly label: string;
}

export const AZS_KINDS: readonly AzsKind[] = [
  { slug: 'deshevye-zapravki', label: 'Дешёвые заправки' },
  { slug: 'dorogie-zapravki', label: 'Дорогие заправки' },
];

/** Информационные страницы CMS, перенесённые со старого сайта (пп. 4 брифа). */
export const CMS_PAGE_SLUGS: readonly string[] = [
  'about',
  'privacy-policy',
  'terms',
  'testimonials',
  'pochemu-neobhodima-predoplata',
];

/** Статические хабы сайта: входят в sitemap независимо от наполнения CMS. */
export const STATIC_HUB_ROUTES: readonly string[] = [
  home(),
  goroda(),
  cenyNaBenzin(),
  queue(),
  toplivnyeKarty(),
  routeHub(),
  blog(),
  voprosy(),
  partners(),
  drivers(),
  calculator(),
  contacts(),
  avtopomoshch(),
  azs(),
  chats(),
  chat(),
];

/**
 * Хабы, у которых есть страница в текущей поставке. Sitemap берёт только их:
 * `/chat` и `/{city}/ochered-na-azs` приходят от шаблонов городских чатов.
 */
export const EXISTING_HUB_ROUTES: readonly string[] = [
  home(),
  goroda(),
  cenyNaBenzin(),
  toplivnyeKarty(),
  routeHub(),
  blog(),
  voprosy(),
  partners(),
  queue(),
  drivers(),
  calculator(),
  contacts(),
  avtopomoshch(),
  azs(),
  chats(),
  chat(),
];

export const routes = {
  home,
  goroda,
  city,
  cityServices,
  cityServicesGroup,
  serviceInCity,
  cityFuelPrices,
  fuelPrices,
  cenyNaBenzin,
  cenyNaBenzinBrand,
  cityAzs,
  cityAzsKind,
  azsKind: cityAzsKind,
  cityQueues,
  chatVoditeley,
  chatVoditeleyFuel,
  chatCity: chatVoditeley,
  chatCityFuel: chatVoditeleyFuel,
  azs,
  chats,
  chat,
  queue,
  queueCity,
  calculatorCity,
  cityAlias,
  avtopomoshch,
  toplivnyeKarty,
  fuelCard,
  routeHub,
  route,
  blog,
  blogPost,
  blogCategory,
  blogCategoryPost,
  blogRoad,
  voprosy,
  voprosyEntry,
  partners,
  partner,
  cases,
  caseEntry,
  drivers,
  driver,
  cityDrivers,
  driverInCity,
  request,
  login,
  account,
  cabinet,
  calculator,
  contacts,
  cmsPage,
} as const;
