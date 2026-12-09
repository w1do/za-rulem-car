import type { ServiceCityLink } from './catalog';
import type {
  CaseEntry,
  FaqEntry,
  FuelCardEntry,
  FuelTypeEntry,
  PartnerEntry,
  RoadEntry,
  ServiceCityEntry,
  ServiceEntry,
  ServiceGroup,
} from './cms/collections';
import { cityLabel, postTitle } from './cms/content';
import type { Category, City, Post } from './cms/types';
import { readMoneyMinor, readNumber, readText } from './cms/values';
import { formatMoneyMinor, formatRublesPrefix } from './format';
import { roadCode, roadLabel } from './roads';

/** Метатеги страниц по шаблонам docs/seo/content-plan.md §4. */

export interface PageMeta {
  readonly title: string;
  readonly description: string | null;
  readonly h1: string;
}

export function serviceGroupLabel(group: ServiceGroup): string {
  return group === 'tehpomosch' ? 'Техпомощь на дороге' : 'Доставка топлива';
}

function serviceName(service: ServiceEntry): string {
  return readText(service.values.name) ?? service.title;
}

function fuelTypeName(entry: FuelTypeEntry): string {
  return readText(entry.values.name) ?? entry.title;
}

function fuelCardName(entry: FuelCardEntry): string {
  return readText(entry.values.name) ?? entry.title;
}

function minPriceMinor(links: readonly ServiceCityLink[]): number | null {
  let min: number | null = null;
  for (const { entry, service } of links) {
    const price =
      readMoneyMinor(entry.values.price_from) ?? readMoneyMinor(service.values.price_from);
    if (price === null) continue;
    min = min === null ? price : Math.min(min, price);
  }
  return min;
}

export function cityPageMeta(city: City): PageMeta {
  const name = cityLabel(city);
  return {
    title: readText(city.seo?.title) ?? `Помощь на дороге в городе ${name} — техпомощь и топливо`,
    description:
      readText(city.seo?.description) ??
      `Техпомощь и доставка топлива в городе ${name}: прикурить, отогреть, заменить АКБ, привезти бензин и дизель. Цены и заявка онлайн.`,
    h1: `Помощь на дороге в городе ${name}`,
  };
}

export function cityServicesPageMeta(city: City): PageMeta {
  const name = cityLabel(city);
  return {
    title: `Услуги в городе ${name} — техпомощь и доставка топлива`,
    description: `Все услуги в городе ${name}: техпомощь на дороге и доставка топлива, условия и заявка онлайн.`,
    h1: `Услуги в городе ${name}`,
  };
}

export function serviceGroupPageMeta(
  group: ServiceGroup,
  city: City,
  links: readonly ServiceCityLink[],
): PageMeta {
  const name = cityLabel(city);
  if (group === 'tehpomosch') {
    return {
      title: `Техпомощь в городе ${name}: выезд 24/7, цены и вызов`,
      description: `Техпомощь на дороге в городе ${name}: прикурить, отогреть, заменить аккумулятор, вытащить лебёдкой, автоэлектрик. Время подачи и цены.`,
      h1: `Техпомощь на дороге в городе ${name}`,
    };
  }

  const price = minPriceMinor(links);
  const priceLabel = formatMoneyMinor(price);
  return {
    title:
      priceLabel === null
        ? `Доставка топлива в городе ${name} — заказ онлайн`
        : `Доставка бензина в городе ${name} — от ${priceLabel}`,
    description: `Привезём бензин АИ-92, АИ-95, АИ-100 и дизель к дому, в гараж или на трассу в городе ${name}. Цена и время подачи — до заказа.`,
    h1: `Доставка топлива в городе ${name}`,
  };
}

export interface ServiceCityMetaInput {
  readonly city: City;
  /** Городская запись; `null` — услуга без данных по городу (страница-заглушка). */
  readonly entry: ServiceCityEntry | null;
  readonly service: ServiceEntry;
}

export function serviceCityPageMeta(input: ServiceCityMetaInput): PageMeta {
  const name = cityLabel(input.city);
  const titleName = serviceName(input.service);
  const base = `${titleName} в городе ${name}`;
  const h1 =
    (input.entry === null ? null : readText(input.entry.values.seo_h1)) ??
    (input.entry === null ? null : readText(input.entry.values.h1)) ??
    base;

  const price = formatRublesPrefix(
    (input.entry === null ? null : readMoneyMinor(input.entry.values.price_from)) ??
      readMoneyMinor(input.service.values.price_from),
  );
  const minutes =
    (input.entry === null ? null : readNumber(input.entry.values.response_time_minutes)) ??
    readNumber(input.service.values.duration_minutes);
  const details: string[] = [];
  if (minutes !== null) details.push(`выезд за ${minutes} мин`);
  if (price !== null) details.push(`цена ${price}`);

  return {
    title: (input.entry === null ? null : readText(input.entry.seo_title)) ?? `${base} — вызов мастера 24/7`,
    description:
      (input.entry === null ? null : readText(input.entry.seo_description)) ??
      (details.length === 0
        ? `${base}. Оставьте заявку — исполнитель приедет.`
        : `${base}: ${details.join(', ')}. Оставьте заявку — исполнитель приедет.`),
    h1,
  };
}

export function cityFuelPricesPageMeta(city: City): PageMeta {
  const name = cityLabel(city);
  return {
    title: `Цены на бензин в городе ${name} на сегодня — АЗС`,
    description: `Цены на бензин и дизель в городе ${name} по АЗС на сегодня: марки топлива, бренды заправок и наличие топлива.`,
    h1: `Цены на бензин в городе ${name} на сегодня`,
  };
}

export function fuelPricesHubMeta(): PageMeta {
  return {
    title: 'Цены на бензин по городам — АЗС и марки',
    description:
      'Цены на бензин и дизель в городах, где работает сервис: марки топлива, сети АЗС и топливные карты.',
    h1: 'Цены на бензин',
  };
}

export function fuelTypePageMeta(city: City, entry: FuelTypeEntry): PageMeta {
  const name = cityLabel(city);
  const fuel = fuelTypeName(entry);
  return {
    title: readText(entry.seo_title) ?? `Цены на ${fuel} в городе ${name} на сегодня`,
    description:
      readText(entry.seo_description) ??
      `Цены на ${fuel} в городе ${name}: данные по АЗС, сравнение заправок и наличие топлива.`,
    h1: readText(entry.values.seo_h1) ?? `Цены на ${fuel} в городе ${name}`,
  };
}

export function fuelBrandPageMeta(city: City, entry: FuelCardEntry): PageMeta {
  const name = cityLabel(city);
  const brand = fuelCardName(entry);
  return {
    title: readText(entry.seo_title) ?? `Цены на бензин ${brand} в городе ${name} сегодня`,
    description:
      readText(entry.seo_description) ??
      `Цены на бензин на АЗС ${brand} в городе ${name}: данные по заправкам и сравнение с другими сетями.`,
    h1: readText(entry.values.seo_h1) ?? `Цены на бензин ${brand} в городе ${name}`,
  };
}

/** `/ceny-na-benzin/{brand}` — бренд по городам России. */
export function fuelBrandLandingMeta(entry: FuelCardEntry): PageMeta {
  const brand = fuelCardName(entry);
  return {
    title: `Цены на бензин ${brand} по городам — АЗС ${brand}`,
    description: `Цены на бензин и дизель на АЗС ${brand} по городам России: где смотреть стоимость, сравнение с другими сетями и условия топливной карты.`,
    h1: `Цены на бензин ${brand} по городам`,
  };
}

export function fuelCardsHubMeta(): PageMeta {
  return {
    title: 'Топливные карты: условия и скидки',
    description:
      'Топливные карты и сети АЗС: условия выпуска, скидки через сервис и где принимают карты.',
    h1: 'Топливные карты',
  };
}

export function fuelCardPageMeta(entry: FuelCardEntry): PageMeta {
  const name = fuelCardName(entry);
  const isStation = entry.values.kind === 'station';
  return {
    title:
      readText(entry.seo_title) ??
      (isStation ? `АЗС ${name}: топливные карты и цены` : `Топливная карта ${name}: условия и скидка`),
    description:
      readText(entry.seo_description) ??
      (isStation
        ? `Сеть АЗС ${name}: топливные карты, условия и цены на топливо.`
        : `Топливная карта ${name}: условия выпуска, где принимают и скидка через сервис.`),
    h1: readText(entry.values.seo_h1) ?? (isStation ? `АЗС ${name}` : `Топливная карта ${name}`),
  };
}

export function routeHubMeta(): PageMeta {
  return {
    title: 'Трассы: помощь на дороге и топливо',
    description:
      'Трассы России: техпомощь на дороге, наличие топлива и заправки. Выберите трассу, чтобы увидеть условия.',
    h1: 'Трассы',
  };
}

export function roadPageMeta(road: RoadEntry): PageMeta {
  const code = roadCode(road);
  const label = roadLabel(road);
  return {
    title: readText(road.values.route_seo_title) ?? `Помощь на дороге ${code}: выезд 24/7`,
    description:
      readText(road.values.route_seo_description) ??
      `Техпомощь и доставка топлива на трассе ${label}: время подачи, условия и заявка онлайн.`,
    h1: readText(road.values.route_seo_h1) ?? `Помощь на дороге ${label}`,
  };
}

export function roadFuelPageMeta(road: RoadEntry | null, post: Post | null): PageMeta {
  const postTitleValue = post === null ? null : postTitle(post);
  const label = road === null ? (postTitleValue ?? 'трассы') : roadLabel(road);
  const code = road === null ? label : roadCode(road);
  const h1 =
    (road === null ? null : readText(road.values.fuel_seo_h1)) ??
    postTitleValue ??
    `Бензин на трассе ${label}`;
  return {
    title:
      (post === null ? null : readText(post.seo?.title)) ??
      (road === null ? null : readText(road.values.fuel_seo_title)) ??
      `Бензин на трассе ${code}: заправки и цены`,
    description:
      (post === null ? null : readText(post.seo?.description)) ??
      (road === null ? null : readText(road.values.fuel_seo_description)) ??
      `Наличие бензина и дизеля на трассе ${label}: АЗС, цены и где заправиться.`,
    h1,
  };
}

export function blogPageMeta(): PageMeta {
  return {
    title: 'Блог о топливе и помощи на дороге',
    description:
      'Статьи о топливе, ценах на бензин, помощи на дороге и трассах: инструкции и разборы для водителей.',
    h1: 'Блог о топливе и помощи на дороге',
  };
}

/** `/blog/{category}` — страница рубрики: title и description из модели страницы. */
export function blogCategoryPageMeta(category: Category): PageMeta {
  const name = readText(category.name) ?? category.slug;
  return {
    title: readText(category.seo?.title) ?? `${name} — статьи блога «За рулём»`,
    description:
      readText(category.seo?.description) ??
      `Статьи рубрики «${name}»: инструкции, разборы и советы для водителей — что делать в дороге и как не переплатить.`,
    h1: name,
  };
}

export function blogPostPageMeta(post: Post): PageMeta {
  const title = postTitle(post);
  return {
    title: readText(post.seo?.title) ?? `${title} — За рулём`,
    description: readText(post.seo?.description),
    h1: title,
  };
}

export function faqHubMeta(): PageMeta {
  return {
    title: 'Вопросы и ответы о топливе и помощи на дороге',
    description:
      'Ответы на частые вопросы о доставке топлива, техпомощи на дороге, ценах на бензин и очередях на АЗС.',
    h1: 'Вопросы и ответы',
  };
}

export function faqPageMeta(entry: FaqEntry): PageMeta {
  const question = readText(entry.values.question) ?? entry.title;
  return {
    title: readText(entry.seo_title) ?? `${question} — ответ`,
    description: readText(entry.seo_description) ?? readText(entry.values.answer_short),
    h1: question,
  };
}

export function citiesPageMeta(): PageMeta {
  return {
    title: 'Города — техпомощь и доставка топлива',
    description:
      'Все города, где работают исполнители: техпомощь, доставка топлива, цены на бензин и заявка онлайн.',
    h1: 'Города',
  };
}

export function partnersHubMeta(): PageMeta {
  return {
    title: 'Партнёры — скидки для водителей',
    description: 'Партнёры сервиса: скидки на топливо, техпомощь и обслуживание автомобиля.',
    h1: 'Партнёры',
  };
}

export function partnerPageMeta(entry: PartnerEntry): PageMeta {
  const name = readText(entry.values.name) ?? entry.title;
  return {
    title: readText(entry.seo_title) ?? `${name} — партнёр`,
    description: readText(entry.seo_description) ?? readText(entry.values.description),
    h1: readText(entry.values.seo_h1) ?? name,
  };
}

export function casePageMeta(entry: CaseEntry): PageMeta {
  return {
    title: readText(entry.seo_title) ?? entry.title,
    description: readText(entry.seo_description) ?? readText(entry.values.problem),
    h1: entry.title,
  };
}

/**
 * Хабы, перенесённые со старого сайта: title, description и H1 — дословно
 * с живого za-rulem.org, чтобы смена поставки не сдвинула выдачу.
 */
export function queuePageMeta(): PageMeta {
  return {
    title: 'Занять очередь на АЗС в Тюмени — живая карта заявок',
    description:
      'Поставьте метку на карте Тюмени, укажите срочность — и свободный водитель займёт для вас очередь на заправке. Тарифы от 3 800 ₽.',
    h1: 'Очередь на АЗС в Тюмени — живая карта заявок',
  };
}

export function driversPageMeta(): PageMeta {
  return {
    title: 'Доставка бензина от 1 часа в Тюмени — АИ-92, АИ-98, АИ-100 и ДТ',
    description:
      'Закажу доставку бензина и дизельного топлива от 1 часа в Тюмени и районах города. Выберите топливо, адрес и скорость выезда.',
    h1: 'Доставка бензина от 1 часа в Тюмени',
  };
}

/** `/{city}/drivers` — каталог исполнителей города (закрывает старые URL). */
export function cityDriversPageMeta(city: City): PageMeta {
  const name = cityLabel(city);
  return {
    title: `Доставка топлива и техпомощь в городе ${name} — исполнители`,
    description: `Исполнители доставки топлива и техпомощи в городе ${name}: рейтинг, отзывы, радиус выезда. Оставьте заявку — ближайший экипаж откликнется.`,
    h1: `Доставка топлива в городе ${name}`,
  };
}

/** `/drivers/{id}` — карточка исполнителя каталога. */
export function executorPageMeta(name: string, city: string, description: string | null): PageMeta {
  return {
    title: `${name} — доставка топлива и техпомощь в городе ${city}`,
    description:
      description ??
      `${name}: доставка топлива и техпомощь в городе ${city}. Рейтинг, отзывы и заявка онлайн.`,
    h1: name,
  };
}

export function avtopomoshchPageMeta(): PageMeta {
  return {
    title: 'Автопомощь на дороге в Тюмени — карта вызовов 24/7',
    description:
      'Буксировка, прикурить АКБ, замена ГРМ, подвоз топлива, лебёдка и вскрытие авто в Тюмени. Поставьте метку на карте — ближайший мастер перезвонит.',
    h1: 'Автопомощь на дороге в Тюмени — карта вызовов',
  };
}

export function azsPageMeta(): PageMeta {
  return {
    title: 'АЗС по городам: дешёвые и дорогие заправки | За Рулём',
    description:
      'Сравните дешёвые и дорогие АЗС по городам: адреса, цены АИ-92, АИ-95, АИ-100 и ДТ, динамика по свежим снимкам Directus.',
    h1: 'Дешёвые и дорогие АЗС по городам',
  };
}

export function chatsPageMeta(): PageMeta {
  return {
    title: 'Чаты по городам АЗС, очереди, где есть бензин, курьеры и доставка | За Рулём',
    description:
      'Найдите городской чат водителей: цены АИ-92, АИ-95, АИ-100 и ДТ с динамикой, сообщения о наличии бензина, очередях на АЗС, курьерах и доставке топлива.',
    h1: 'Чаты по городам о бензине и ситуации на АЗС',
  };
}

export function calculatorPageMeta(): PageMeta {
  return {
    title: 'Расчет доставки топлива в Тюмени | Цена подвоза топлива',
    description:
      'Рассчитайте цену доставки бензина в Тюмени: минимальный выезд от 6 000 ₽ (включая 20 л), скидка 10% от 60 л. Посмотрите предварительную стоимость и оставьте заявку.',
    h1: 'Расчет доставки топлива',
  };
}

export function contactsPageMeta(): PageMeta {
  return {
    title: 'Контакты сервиса «За рулём» — заявка на помощь водителю',
    description:
      'Контакты сервиса «За рулём»: оставьте заявку на дорожную помощь или анкету курьера. Город, местоположение и условия выезда уточняются для каждого обращения.',
    h1: 'Контакты',
  };
}
