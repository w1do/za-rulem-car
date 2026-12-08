import { DEFAULT_CITY_SLUG, publicCitySlug } from './cities';
import { readText } from './cms/values';
import type { MenuContent } from './cms/content';
import { routes } from './routes';

export interface MenuLink {
  readonly href: string;
  readonly label: string;
}

export interface MenuGroup {
  readonly title: string;
  readonly links: readonly MenuLink[];
  readonly more: MenuLink | null;
}

const MAX_MENU_CITIES = 10;
const MAX_MENU_SERVICES = 8;
const MAX_MENU_FUEL_CARDS = 5;

/**
 * Мега-меню из тех же справочников CMS, что и страницы (docs/seo/site-structure.md §8):
 * пять колонок, названия и ссылки не расходятся с контентом.
 */
export function buildMegaMenu(content: MenuContent): readonly MenuGroup[] {
  const citySlug = DEFAULT_CITY_SLUG;

  const serviceLinks: MenuLink[] = [
    { href: routes.cityServicesGroup(citySlug, 'tehpomosch'), label: 'Техпомощь на дороге' },
    { href: routes.cityServicesGroup(citySlug, 'toplivo'), label: 'Доставка топлива' },
  ];
  for (const service of content.services.slice(0, MAX_MENU_SERVICES)) {
    const name = readText(service.values.short_name) ?? readText(service.values.name) ?? service.title;
    const group = readText(service.values.parent_slug) ?? 'tehpomosch';
    if (group !== 'tehpomosch' && group !== 'toplivo') continue;
    serviceLinks.push({ href: routes.serviceInCity(citySlug, group, service.slug), label: name });
  }

  const fuelLinks: MenuLink[] = [
    { href: routes.cityFuelPrices(citySlug), label: 'Цены на бензин в городе' },
    ...content.fuelTypes.map((fuel) => ({
      href: routes.fuelPrices(citySlug, fuel.slug),
      label: readText(fuel.values.name) ?? fuel.title,
    })),
    { href: routes.cityQueues(citySlug), label: 'Очереди на АЗС' },
    { href: routes.toplivnyeKarty(), label: 'Топливные карты' },
  ];

  const cityLinks: MenuLink[] = content.cities
    .slice(0, MAX_MENU_CITIES)
    .map((city) => ({ href: routes.city(publicCitySlug(city.slug)), label: city.name }));

  const fuelCardLinks: MenuLink[] = [
    { href: routes.partners(), label: 'Партнёры со скидками' },
    { href: routes.drivers(), label: 'Каталог исполнителей' },
    ...content.fuelCards.slice(0, MAX_MENU_FUEL_CARDS).map((card) => ({
      href: routes.fuelCard(card.slug),
      label: readText(card.values.name) ?? card.title,
    })),
  ];

  return [
    { title: 'Услуги', links: serviceLinks, more: { href: routes.cityServices(citySlug), label: 'Все услуги города' } },
    { title: 'Топливо', links: fuelLinks, more: { href: routes.cenyNaBenzin(), label: 'Цены по России' } },
    { title: 'Города', links: cityLinks, more: { href: routes.goroda(), label: 'Все города' } },
    { title: 'Партнёры и карты', links: fuelCardLinks, more: { href: routes.toplivnyeKarty(), label: 'Все топливные карты' } },
    {
      title: 'Полезное',
      links: [
        { href: routes.avtopomoshch(), label: 'Автопомощь на карте' },
        { href: routes.queue(), label: 'Занять очередь на АЗС' },
        { href: routes.azs(), label: 'Аналитика АЗС' },
        { href: routes.chats(), label: 'Чаты по городам' },
        { href: routes.blog(), label: 'Блог' },
        { href: routes.voprosy(), label: 'Вопросы и ответы' },
        { href: routes.routeHub(), label: 'Трассы' },
        { href: routes.calculator(), label: 'Калькулятор' },
        { href: routes.contacts(), label: 'Контакты' },
      ],
      more: null,
    },
  ];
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
      links: content.cities
        .slice(0, 12)
        .map((city) => ({ href: routes.city(publicCitySlug(city.slug)), label: city.name })),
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
