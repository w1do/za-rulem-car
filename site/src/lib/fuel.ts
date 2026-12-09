import type { FuelCardEntry, FuelTypeEntry } from './cms/collections';
import { readBoolean, readText } from './cms/values';
import { routes } from './routes';
import type { FaqItem } from './seo';
import { canonicalPath } from './seo';

/**
 * Роутер `/{city}/ceny-na-benzin/{slug}`: сначала марка топлива, затем бренд АЗС
 * (docs/seo/site-structure.md §9). Страница бренда — только у сети с включёнными ценами.
 */

export function isFuelPriceBrandPageEnabled(card: FuelCardEntry): boolean {
  return card.values.kind === 'station' && readBoolean(card.values.price_page_enabled) !== false;
}

/** У карточки бренда есть текст: без него страница была бы заглушкой. */
export function hasFuelBrandContent(card: FuelCardEntry): boolean {
  return readText(card.values.body) !== null || readText(card.values.description) !== null;
}

/**
 * `/{city}/ceny-na-benzin/{brand}`: индексируется только сеть АЗС с открытой
 * страницей цен и содержательной карточкой. Топливная карта (`kind=card`) не
 * сеть заправок: цен по городу у неё нет, поэтому её городская страница остаётся
 * `noindex`, а индексируется бренд-хаб `/ceny-na-benzin/{brand}`.
 */
export function isFuelBrandCityIndexable(card: FuelCardEntry): boolean {
  if (readBoolean(card.values.seo_noindex) === true) return false;
  return isFuelPriceBrandPageEnabled(card) && hasFuelBrandContent(card);
}

/** `/ceny-na-benzin/{brand}` — бренд по городам: индекс при наличии текста карточки. */
export function isFuelBrandHubIndexable(card: FuelCardEntry): boolean {
  return readBoolean(card.values.seo_noindex) !== true && hasFuelBrandContent(card);
}

export interface FuelBrandFaqInput {
  readonly brandName: string;
  /** Сеть АЗС: у неё есть заправки в городе, у топливной карты — только точки приёма. */
  readonly isStation: boolean;
  /** Город страницы; `null` — бренд по городам. */
  readonly cityName: string | null;
}

/**
 * FAQ страницы бренда: три вопроса о ценах, заправках и оплате. Отвечаем только
 * тем, что знаем: сводных цен по сети у сервиса нет, адреса АЗС задаёт оператор.
 */
export function fuelBrandFaq(input: FuelBrandFaqInput): readonly FaqItem[] {
  const brand = input.brandName;
  const city = input.cityName;

  if (city === null) {
    return [
      {
        question: `Где смотреть цены ${brand} по городам?`,
        answer: `Стоимость литра смотрите в разделе цен на бензин: выберите свой город. Сводных цен по всей сети ${brand} у сервиса пока нет — сравнивать марки и другие сети удобнее на странице цен города.`,
      },
      {
        question: `Есть ли у ${brand} топливная карта?`,
        answer: input.isStation
          ? `Да: карта ${brand} позволяет оплачивать топливо на заправках сети безналично. Условия выпуска, лимиты и отчётность смотрите на странице топливной карты.`
          : `«${brand}» — это топливная карта: ей платят за топливо на АЗС партнёрской сети. Список точек и правила списания задаёт оператор карты.`,
      },
      {
        question: 'Почему цена литра отличается в разных городах?',
        answer:
          'Цена складывается из закупки топлива, доставки до заправки, региона и налогов. На трассе литр обычно дороже городского, а акции сети не всегда суммируются со скидкой по карте.',
      },
    ];
  }

  return [
    {
      question: `Где заправиться ${brand} в городе ${city}?`,
      answer: input.isStation
        ? `АЗС сети ${brand} работают в городе ${city}: набор марок и адрес уточняйте на заправке или в приложении сети. Сравнить стоимость с другими сетями можно в разделе цен города.`
        : `Карта ${brand} — безналичная оплата на АЗС партнёрской сети: где именно её принимают в городе ${city}, уточняйте у оператора карты.`,
    },
    {
      question: `Сколько стоит литр ${brand} в городе ${city}?`,
      answer: `Цену обновляют на стеле каждой заправки. Сводных данных по сети в городе ${city} у сервиса пока нет — смотрите раздел цен города, чтобы сравнить марки и другие сети.`,
    },
    {
      question: `Как оплатить топливо ${brand}?`,
      answer: input.isStation
        ? `Наличными или картой на кассе, а также топливной картой сети ${brand}: она позволяет платить безналично и вести учёт расхода.`
        : `Картой ${brand}: оплата проходит безналично, а операции попадают в отчёт оператора карты.`,
    },
  ];
}

export type FuelPricePage =
  | { readonly kind: 'fuel'; readonly entry: FuelTypeEntry }
  | { readonly kind: 'brand'; readonly entry: FuelCardEntry; readonly pricePageEnabled: boolean };

/**
 * Бренд в городе: страница отдаётся для любого опубликованного бренда.
 * `price_page_enabled=false` не делает адрес 404 — страница показывает
 * заглушку «цены собираем» и уходит в `noindex`.
 */
export function resolveFuelPricePage(
  fuelTypes: readonly FuelTypeEntry[],
  fuelCards: readonly FuelCardEntry[],
  slug: string,
): FuelPricePage | null {
  const fuel = fuelTypes.find((entry) => entry.slug === slug);
  if (fuel !== undefined) return { kind: 'fuel', entry: fuel };

  const brand = fuelCards.find((entry) => entry.slug === slug);
  if (brand === undefined) return null;
  return { kind: 'brand', entry: brand, pricePageEnabled: isFuelPriceBrandPageEnabled(brand) };
}

/** `/ceny-na-benzin/{brand}`: бренд по городам, без привязки к городу. */
export function resolveFuelBrandLanding(
  fuelCards: readonly FuelCardEntry[],
  slug: string,
): FuelCardEntry | null {
  return fuelCards.find((entry) => entry.slug === slug) ?? null;
}

/**
 * Canonical `/{city}/ceny-na-benzin/{slug}`: `seo_canonical` карточки ведёт на
 * глобальную страницу `/toplivnye-karty/{slug}`, поэтому городские страницы цен
 * с этим значением склеиваются с ней; без значения — собственный адрес страницы.
 */
export function fuelPriceCanonicalPath(
  citySlug: string,
  entry: FuelTypeEntry | FuelCardEntry,
): string {
  return canonicalPath(routes.fuelPrices(citySlug, entry.slug), readText(entry.values.seo_canonical));
}

/** Canonical `/toplivnye-karty/{slug}`: значение CMS карточки или собственный адрес. */
export function fuelCardCanonicalPath(card: FuelCardEntry): string {
  return canonicalPath(routes.fuelCard(card.slug), readText(card.values.seo_canonical));
}
