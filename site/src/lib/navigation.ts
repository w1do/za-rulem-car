import type { IconName } from '../components/ui/Icon.astro';
import { blogPostPath } from './blog';
import { findCityByPublicSlug } from './catalog';
import { DEFAULT_CITY_SLUG, publicCitySlug } from './cities';
import { postTitle } from './cms/content';
import type { MenuContent } from './cms/content';
import type { Category, Post } from './cms/types';
import { readText } from './cms/values';
import { routes } from './routes';

export interface MenuLink {
  readonly href: string;
  readonly label: string;
}

/**
 * Пункт мега-меню: иконка в плитке и одна строка пояснения под заголовком.
 * Подвал и выбор города работают с более простым `MenuLink`.
 */
export interface MenuItem extends MenuLink {
  readonly icon: IconName;
  readonly description: string;
}

export interface MenuGroup<TLink extends MenuLink = MenuLink> {
  readonly title: string;
  readonly links: readonly TLink[];
  readonly more: MenuLink | null;
  /** Города: компактный список имён в две подколонки, без плиток и описаний. */
  readonly compact?: boolean;
}

/** Пункт с иконкой: компактные группы (города) обходятся без плиток и описаний. */
export function isMenuItem(link: MenuLink): link is MenuItem {
  return 'icon' in link;
}

/** Карточка блога справа в мега-меню: свежий пост и переход в листинг. */
export interface MenuPromo {
  readonly href: string;
  readonly title: string;
  readonly description: string | null;
  readonly image: { readonly src: string; readonly alt: string } | null;
}

const MAX_MENU_CITIES = 10;
/** Две услуги-ветки плюс четыре из справочника: колонка не длиннее шести строк. */
const MAX_MENU_SERVICES = 4;

/** Иконка и пояснение услуги: у каждого пункта своё, без повторов. */
const SERVICE_MENU_ITEMS: Readonly<Record<string, { icon: IconName; description: string }>> = {
  'prikurit-avto': { icon: 'bolt', description: 'Запустим двигатель от пускового' },
  'otogrev-avto': { icon: 'defrost', description: 'Прогреем мотор и салон' },
  'zamena-akkumulyatora': { icon: 'battery', description: 'Привезём и поставим новый' },
  'vytaschit-iz-gryazi-lebedkoy': { icon: 'tow-truck', description: 'Вытащим из грязи и снега' },
  'vyezdnoy-shinomontazh': { icon: 'tire', description: 'Поможем с колесом на дороге' },
  avtoelektrik: { icon: 'plug', description: 'Найдём причину и починим' },
  'vyezdnoy-master': { icon: 'toolbox', description: 'Мелкий ремонт на месте' },
  'podvoz-benzina': { icon: 'canister', description: 'Бензин к машине по адресу' },
  'podvoz-dizelya': { icon: 'canister', description: 'Дизель к вашей машине' },
  'podvoz-topliva': { icon: 'canister', description: 'Топливо по адресу и в дорогу' },
};

const SERVICE_GROUP_ICONS: Readonly<Record<string, IconName>> = {
  tehpomosch: 'wrench',
  toplivo: 'canister',
};

const SERVICE_GROUP_DESCRIPTIONS: Readonly<Record<string, string>> = {
  tehpomosch: 'Мастер приедет к машине',
  toplivo: 'Топливо по адресу и в дорогу',
};

/** Ссылки на города из справочника CMS: меню, шапка и подвал берут один список. */
export function buildCityLinks(
  content: MenuContent,
  limit = MAX_MENU_CITIES,
): readonly MenuLink[] {
  return content.cities
    .slice(0, limit)
    .map((city) => ({ href: routes.city(publicCitySlug(city.slug)), label: city.name }));
}

/**
 * Города мега-меню: те же десять крупных, что и в остальных разделах, плюс
 * текущий город — иначе в списке нечего подсветить (Тюмени может не быть в топ-10).
 */
function buildMenuCityLinks(content: MenuContent, citySlug: string | null): readonly MenuLink[] {
  const links = buildCityLinks(content);
  if (citySlug === null || links.some((link) => link.href === routes.city(citySlug))) return links;
  const current = findCityByPublicSlug(content.cities, citySlug);
  return current === null ? links : [{ href: routes.city(citySlug), label: current.name }, ...links];
}

/**
 * Мега-меню из тех же справочников CMS, что и страницы (docs/seo/site-structure.md §8):
 * пять коротких колонок, названия и ссылки не расходятся с контентом. Городские
 * разделы ведут в текущий город, без города — в нейтральные хабы: висячих 301 и 404 нет.
 */
export function buildMegaMenu(
  content: MenuContent,
  citySlug: string | null,
): readonly MenuGroup[] {
  const serviceLinks: MenuItem[] = [
    {
      href: citySlug === null ? routes.goroda() : routes.cityServicesGroup(citySlug, 'tehpomosch'),
      label: 'Техпомощь на дороге',
      icon: 'tow-truck',
      description: 'Выезд к машине круглосуточно',
    },
    {
      href: citySlug === null ? routes.goroda() : routes.cityServicesGroup(citySlug, 'toplivo'),
      label: 'Доставка топлива',
      icon: 'canister',
      description: 'Бензин и дизель по адресу',
    },
  ];
  for (const service of content.services.slice(0, MAX_MENU_SERVICES)) {
    const name = readText(service.values.short_name) ?? readText(service.values.name) ?? service.title;
    // Записи-ветки (`tehpomosch`, `toplivo`) — не услуги: ссылка на них даёт 404.
    const group = readText(service.values.parent_slug);
    if (group !== 'tehpomosch' && group !== 'toplivo') continue;
    const menuItem = SERVICE_MENU_ITEMS[service.slug];
    serviceLinks.push({
      href: citySlug === null ? routes.goroda() : routes.serviceInCity(citySlug, group, service.slug),
      label: name,
      icon: menuItem?.icon ?? SERVICE_GROUP_ICONS[group] ?? 'wrench',
      description: menuItem?.description ?? SERVICE_GROUP_DESCRIPTIONS[group] ?? 'Помощь на дороге',
    });
  }

  const fuelLinks: MenuItem[] = [
    {
      href: citySlug === null ? routes.cenyNaBenzin() : routes.cityFuelPrices(citySlug),
      label: 'Цены на бензин',
      icon: 'price-tag',
      description: 'АИ-92, АИ-95, ДТ в вашем городе',
    },
    {
      href: citySlug === null ? routes.queue() : routes.cityQueues(citySlug),
      label: 'Очереди на АЗС',
      icon: 'clock',
      description: 'Где заправиться без ожидания',
    },
    {
      href: routes.cenyNaBenzin(),
      label: 'Цены по России',
      icon: 'map',
      description: 'Средние цены по регионам',
    },
  ];

  const cityLinks = buildMenuCityLinks(content, citySlug);

  const fuelCardLinks: MenuItem[] = [
    {
      href: routes.partners(),
      label: 'Партнёры со скидками',
      icon: 'handshake',
      description: 'Скидки для водителей',
    },
    {
      href: routes.drivers(),
      label: 'Каталог исполнителей',
      icon: 'users',
      description: 'Водители рядом с вами',
    },
    {
      href: routes.toplivnyeKarty(),
      label: 'Топливные карты',
      icon: 'fuel-card',
      description: 'Скидка на литр у сети',
    },
  ];

  const usefulLinks: MenuItem[] = [
    {
      href: routes.avtopomoshch(),
      label: 'Автопомощь на карте',
      icon: 'map',
      description: 'Сервисы рядом на карте',
    },
    {
      href: routes.queue(),
      label: 'Занять очередь',
      icon: 'clock',
      description: 'Место на заправке заранее',
    },
    {
      href: routes.azs(),
      label: 'Аналитика АЗС',
      icon: 'fuel',
      description: 'Рейтинг заправок города',
    },
    {
      href: routes.chats(),
      label: 'Чаты по городам',
      icon: 'chat',
      description: 'Спросить у водителей',
    },
    {
      href: routes.blog(),
      label: 'Блог',
      icon: 'book',
      description: 'Разборы и советы на дорогу',
    },
    {
      href: routes.routeHub(),
      label: 'Трассы',
      icon: 'road',
      description: 'Топливо на трассах',
    },
  ];

  return [
    {
      title: 'Услуги',
      links: serviceLinks,
      more: {
        href: citySlug === null ? routes.goroda() : routes.cityServices(citySlug),
        label: 'Все услуги города',
      },
    },
    { title: 'Топливо', links: fuelLinks, more: null },
    { title: 'Города', links: cityLinks, more: { href: routes.goroda(), label: 'Все города' }, compact: true },
    {
      title: 'Партнёры и карты',
      links: fuelCardLinks,
      more: { href: routes.toplivnyeKarty(), label: 'Все топливные карты' },
    },
    { title: 'Полезное', links: usefulLinks, more: { href: routes.voprosy(), label: 'Вопросы и ответы' } },
  ];
}

/**
 * Карточка блога в мега-меню: последний опубликованный пост. Обложки может
 * не быть — тогда карточка идёт без картинки, а ссылка всё равно работает.
 * Адрес поста — рубричный (`/blog/{рубрика}/{slug}`), как в листинге блога.
 */
export function buildMenuPromo(
  posts: readonly Post[],
  categories: readonly Category[],
): MenuPromo | null {
  let latest: Post | null = null;
  for (const post of posts) {
    if (post.status !== 'published' || post.published_at === null) continue;
    if (latest === null || post.published_at > (latest.published_at ?? '')) latest = post;
  }
  if (latest === null) return null;
  return {
    href: blogPostPath(latest, categories),
    title: postTitle(latest),
    description: latest.seo?.description ?? null,
    image: latest.cover === null ? null : { src: latest.cover.url, alt: latest.cover.alt ?? '' },
  };
}

/** Подвал: перелинковка на хабы и города (городские разделы иначе остаются без ссылок). */
export function buildFooterMenu(content: MenuContent): readonly MenuGroup[] {
  const citySlug = DEFAULT_CITY_SLUG;
  return [
    {
      title: 'Услуги',
      links: [
        { href: routes.cityServicesGroup(citySlug, 'tehpomosch'), label: 'Техпомощь' },
        { href: routes.cityServicesGroup(citySlug, 'toplivo'), label: 'Доставка топлива' },
        { href: routes.cenyNaBenzin(), label: 'Цены на бензин' },
        { href: routes.toplivnyeKarty(), label: 'Топливные карты' },
        { href: routes.queue(), label: 'Очереди на АЗС' },
      ],
      more: null,
    },
    {
      title: 'Города',
      links: buildCityLinks(content, 12),
      more: { href: routes.goroda(), label: 'Все города' },
    },
    {
      title: 'Полезное',
      links: [
        { href: routes.avtopomoshch(), label: 'Автопомощь на карте' },
        { href: routes.queue(), label: 'Занять очередь на АЗС' },
        { href: routes.chats(), label: 'Чаты по городам' },
        { href: routes.blog(), label: 'Блог' },
        { href: routes.voprosy(), label: 'Вопросы и ответы' },
        { href: routes.routeHub(), label: 'Трассы' },
        { href: routes.partners(), label: 'Партнёры' },
        { href: routes.drivers(), label: 'Исполнители' },
      ],
      more: null,
    },
  ];
}
