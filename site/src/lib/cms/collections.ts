import type { Entry, FaqItemValues, ImageValue, MoneyValue } from './types';

/**
 * Типы `values` коллекций CMS по `docs/seo/content-plan.md` §2 и схеме коллекций.
 * Связи между коллекциями — text-поля со slug записи (список — через запятую),
 * города — публичные slug-и сайта, а не slug-и справочника CMS.
 */

export type TextField = string | null;
export type NumberField = number | null;
export type BooleanField = boolean | null;
export type DateField = string | null;
export type LinkField = string | null;
export type ColorField = string | null;
export type MoneyField = MoneyValue | number | null;
export type MediaField = ImageValue | number | null;
export type GalleryField = readonly (ImageValue | number)[] | null;

export interface SeoValueFields {
  readonly seo_canonical?: TextField;
  readonly seo_noindex?: BooleanField;
  readonly og_image?: MediaField;
}

export interface ServiceValues extends SeoValueFields {
  readonly name?: TextField;
  readonly short_name?: TextField;
  readonly parent_slug?: TextField;
  readonly description?: TextField;
  readonly body?: TextField;
  readonly price_from?: MoneyField;
  readonly duration_minutes?: NumberField;
  readonly icon?: MediaField;
  readonly hero_image?: MediaField;
  readonly gallery?: GalleryField;
  readonly faq_refs?: TextField;
  readonly related_articles?: TextField;
  readonly seo_h1?: TextField;
  readonly sort?: NumberField;
  readonly is_published?: BooleanField;
}

export interface ServiceCityValues extends SeoValueFields {
  readonly service?: TextField;
  readonly city?: TextField;
  readonly h1?: TextField;
  readonly intro?: TextField;
  readonly body?: TextField;
  readonly price_from?: MoneyField;
  readonly price_note?: TextField;
  readonly response_time_minutes?: NumberField;
  readonly is_available?: BooleanField;
  readonly faq?: TextField;
  readonly related_cities?: TextField;
  readonly hero_image?: MediaField;
  readonly seo_h1?: TextField;
  readonly sort?: NumberField;
  readonly is_published?: BooleanField;
}

export interface FuelTypeValues extends SeoValueFields {
  readonly name?: TextField;
  readonly octane?: NumberField;
  readonly description?: TextField;
  readonly icon?: MediaField;
  readonly color?: ColorField;
  readonly seo_h1?: TextField;
  readonly sort?: NumberField;
  readonly is_published?: BooleanField;
}

export interface FuelCardValues extends SeoValueFields {
  readonly name?: TextField;
  readonly kind?: 'card' | 'station' | null;
  readonly description?: TextField;
  readonly body?: TextField;
  readonly discount_percent?: NumberField;
  readonly card_price?: MoneyField;
  readonly partner?: TextField;
  readonly logo?: MediaField;
  readonly gallery?: GalleryField;
  readonly price_page_enabled?: BooleanField;
  readonly seo_h1?: TextField;
  readonly sort?: NumberField;
  readonly is_published?: BooleanField;
}

export interface RoadValues extends SeoValueFields {
  readonly name?: TextField;
  readonly code?: TextField;
  readonly length_km?: NumberField;
  readonly regions?: TextField;
  readonly route_body?: TextField;
  readonly fuel_body?: TextField;
  readonly azs_list?: TextField;
  readonly map?: LinkField;
  readonly hero_image?: MediaField;
  readonly route_seo_title?: TextField;
  readonly route_seo_description?: TextField;
  readonly route_seo_h1?: TextField;
  readonly fuel_seo_title?: TextField;
  readonly fuel_seo_description?: TextField;
  readonly fuel_seo_h1?: TextField;
  readonly sort?: NumberField;
  readonly is_published?: BooleanField;
}

export interface PartnerValues extends SeoValueFields {
  readonly name?: TextField;
  readonly logo?: MediaField;
  readonly description?: TextField;
  readonly body?: TextField;
  readonly discount?: TextField;
  readonly cities?: TextField;
  readonly services?: TextField;
  readonly site_url?: LinkField;
  readonly phone?: TextField;
  /** Точка партнёра: если задана, расстояние считается до неё, а не до центров городов. */
  readonly latitude?: NumberField;
  readonly longitude?: NumberField;
  readonly gallery?: GalleryField;
  readonly seo_h1?: TextField;
  readonly sort?: NumberField;
  readonly is_published?: BooleanField;
}

export interface FaqValues {
  readonly question?: TextField;
  readonly answer_short?: TextField;
  readonly answer?: TextField;
  readonly cluster?: 'dostavka-topliva' | 'tehpomosch-na-doroge' | 'ceny-na-benzin' | 'ocheredi-na-azs' | null;
  readonly cities?: TextField;
  readonly services?: TextField;
  readonly sort?: NumberField;
  readonly is_published?: BooleanField;
}

export interface CaseValues extends SeoValueFields {
  /** Поле старой заглушки, сайт его игнорирует. */
  readonly name?: TextField;
  /** Поле старой заглушки, сайт его игнорирует. */
  readonly image?: MediaField;
  readonly city?: TextField;
  readonly service?: TextField;
  readonly problem?: TextField;
  readonly solution?: TextField;
  readonly result?: TextField;
  readonly price?: MoneyField;
  readonly duration_minutes?: NumberField;
  readonly date?: DateField;
  readonly photos?: GalleryField;
  readonly review?: TextField;
  readonly is_published?: BooleanField;
}

export interface ReviewValues {
  readonly author?: TextField;
  readonly city?: TextField;
  readonly service?: TextField;
  readonly rating?: NumberField;
  readonly text?: TextField;
  readonly date?: DateField;
  readonly source?: 'site' | 'yandex' | '2gis' | 'vk' | null;
  readonly source_url?: LinkField;
  readonly photo?: MediaField;
  readonly is_published?: BooleanField;
}

export const HOME_SECTION_KINDS = [
  'hero',
  'services',
  'map',
  'cities',
  'partners',
  'cases',
  'blog',
  'faq',
  'how_it_works',
  'why_us',
  'reviews',
  'numbers',
  'safety',
  'road_help',
  'cta',
  'footer_cta',
] as const;

export type HomeSectionKind = (typeof HOME_SECTION_KINDS)[number];

export type HomeSectionLayout = 'grid' | 'carousel' | 'list' | 'split';

export interface HomeSectionValues {
  readonly subtitle?: TextField;
  readonly kind?: HomeSectionKind | null;
  readonly layout?: HomeSectionLayout | null;
  readonly body?: TextField;
  readonly items?: TextField;
  readonly image?: MediaField;
  readonly background_color?: ColorField;
  readonly sort?: NumberField;
  readonly is_published?: BooleanField;
}

export type ServiceEntry = Entry<ServiceValues>;
export type ServiceCityEntry = Entry<ServiceCityValues>;
export type FuelTypeEntry = Entry<FuelTypeValues>;
export type FuelCardEntry = Entry<FuelCardValues>;
export type RoadEntry = Entry<RoadValues>;
export type PartnerEntry = Entry<PartnerValues>;
export type FaqEntry = Entry<FaqValues>;
export type FaqItemEntry = Entry<FaqItemValues>;
export type CaseEntry = Entry<CaseValues>;
export type ReviewEntry = Entry<ReviewValues>;
export type HomeSectionEntry = Entry<HomeSectionValues>;

export const COLLECTIONS = {
  services: 'services',
  serviceCity: 'service-city',
  fuelTypes: 'fuel-types',
  fuelCards: 'fuel-cards',
  roads: 'roads',
  partners: 'partners',
  faq: 'faq',
  faqItems: 'faq-items',
  cases: 'cases',
  reviews: 'reviews',
  homeSections: 'home-sections',
} as const;

export type CollectionSlug = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

/** Ветки услуг: `services.parent_slug`, публичный сегмент URL `/{city}/services/{group}`. */
export const SERVICE_GROUPS = ['tehpomosch', 'toplivo'] as const;

export type ServiceGroup = (typeof SERVICE_GROUPS)[number];
