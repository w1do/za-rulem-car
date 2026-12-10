/**
 * Ближайшие сервисы карты главной: расстояние по прямой до точки человека,
 * ранжирование карточек и поиск по ним. Модуль чистый — его импортируют и
 * серверная разметка секции, и React-остров, поэтому здесь нет ни CMS, ни
 * маршрутов: партнёр приходит уже собранным (`components/home/map-partners-data`).
 */

/** Точка на карте: та же форма, что у метки города, но без подписи. */
export interface GeoPoint {
  readonly latitude: number;
  readonly longitude: number;
}

/** Город партнёра с координатами: по ним считается расстояние. */
export interface PartnerCity extends GeoPoint {
  readonly slug: string;
  readonly name: string;
}

export interface PartnerLogo {
  readonly url: string;
  readonly alt: string | null;
}

/** Партнёр в том виде, в котором его видят панель, карта и модалка заявки. */
export interface NearbyPartner {
  readonly slug: string;
  readonly name: string;
  /** Инициалы для монограммы, когда логотипа нет. */
  readonly initials: string;
  readonly description: string | null;
  readonly discount: string | null;
  readonly services: readonly string[];
  readonly phone: string | null;
  readonly siteUrl: string | null;
  /** Страница партнёра на сайте: ссылка карточки, когда телефона нет. */
  readonly href: string;
  readonly logo: PartnerLogo | null;
  readonly sort: number | null;
  /** Свои координаты партнёра из CMS; нет — считаем по центрам его городов. */
  readonly point: GeoPoint | null;
  readonly cities: readonly PartnerCity[];
}

/** Сколько карточек показываем сразу и на сколько растёт список по «Показать ещё». */
export const NEARBY_PAGE_SIZE = 6;

/** Сколько тегов услуг влезает в карточку, остальное прячется. */
export const NEARBY_SERVICE_TAGS = 3;

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Расстояние по большому кругу (формула гаверсинуса) в километрах. */
export function haversineKm(from: GeoPoint, to: GeoPoint): number {
  const deltaLat = toRadians(to.latitude - from.latitude);
  const deltaLon = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(deltaLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Тысячи отделяем неразрывным пробелом: «1 250», без зависимости от локали машины. */
function groupedDigits(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/gu, '\u00a0');
}

/** Подпись расстояния: «≈ 3,4 км» рядом, «≈ 1 250 км» далеко. */
export function distanceLabel(km: number): string {
  const safe = Number.isFinite(km) && km > 0 ? km : 0;
  if (safe < 10) return `≈ ${(Math.round(safe * 10) / 10).toFixed(1).replace('.', ',')} км`;
  return `≈ ${groupedDigits(Math.round(safe))} км`;
}

/** Координаты для поля и подписи: пять знаков — точность около метра. */
export function formatCoords(point: GeoPoint): string {
  return `${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`;
}

export interface PartnerDistance {
  readonly km: number;
  readonly cityName: string | null;
}

/** Ближайший город партнёра: он подписывает карточку, когда своих координат нет. */
function nearestCity(partner: NearbyPartner, point: GeoPoint): PartnerDistance | null {
  let best: PartnerDistance | null = null;
  for (const city of partner.cities) {
    const km = haversineKm(point, city);
    if (best === null || km < best.km) best = { km, cityName: city.name };
  }
  return best;
}

/**
 * Расстояние до партнёра. Свои координаты важнее: точка партнёра не зависит от
 * того, в каких городах он отмечен. Иначе — минимум по центрам его городов,
 * потому что доехать можно до ближайшего из них.
 */
export function partnerDistance(partner: NearbyPartner, point: GeoPoint): PartnerDistance | null {
  const nearest = nearestCity(partner, point);
  if (partner.point !== null) {
    return { km: haversineKm(point, partner.point), cityName: nearest?.cityName ?? null };
  }
  return nearest;
}

/** Строка карточки: партнёр, расстояние до него и город, до которого считали. */
export interface RankedPartner {
  readonly partner: NearbyPartner;
  readonly km: number | null;
  readonly cityName: string | null;
}

function bySort(left: NearbyPartner, right: NearbyPartner): number {
  return (left.sort ?? Number.MAX_SAFE_INTEGER) - (right.sort ?? Number.MAX_SAFE_INTEGER);
}

function byName(left: NearbyPartner, right: NearbyPartner): number {
  return left.name.localeCompare(right.name, 'ru');
}

/**
 * Порядок карточек: с выбранной точкой — от близких к далёким, без неё — по
 * `sort` из CMS. Партнёр без координат и городов уходит в конец: расстояние
 * неизвестно, но карточка остаётся.
 */
export function rankNearby(
  partners: readonly NearbyPartner[],
  point: GeoPoint | null,
): readonly RankedPartner[] {
  const ranked: RankedPartner[] = partners.map((partner) => {
    if (point === null) {
      return { partner, km: null, cityName: partner.cities[0]?.name ?? null };
    }
    const distance = partnerDistance(partner, point);
    return distance === null
      ? { partner, km: null, cityName: null }
      : { partner, km: distance.km, cityName: distance.cityName };
  });

  return ranked.sort((left, right) => {
    if (left.km !== null && right.km !== null) {
      return left.km - right.km || bySort(left.partner, right.partner) || byName(left.partner, right.partner);
    }
    if (left.km !== null) return -1;
    if (right.km !== null) return 1;
    return bySort(left.partner, right.partner) || byName(left.partner, right.partner);
  });
}

/** Запрос поиска: регистр не важен, «ё» ищется как «е», лишние пробелы схлопываются. */
function normalizeQuery(value: string): string {
  return value.toLowerCase().replaceAll('ё', 'е').replaceAll(/\s+/gu, ' ').trim();
}

function partnerMatches(partner: NearbyPartner, needle: string): boolean {
  if (normalizeQuery(partner.name).includes(needle)) return true;
  return partner.services.some((service) => normalizeQuery(service).includes(needle));
}

/** Поиск по названию партнёра и его услугам; пустой запрос возвращает весь список. */
export function searchNearby(
  partners: readonly NearbyPartner[],
  query: string,
): readonly NearbyPartner[] {
  const needle = normalizeQuery(query);
  if (needle === '') return partners;
  return partners.filter((partner) => partnerMatches(partner, needle));
}

export interface NearbyList {
  readonly items: readonly RankedPartner[];
  /** Сколько карточек прошло поиск: по нему решается, показывать ли «Показать ещё». */
  readonly total: number;
}

/** Готовая выдача панели: поиск, близость, лимит видимых карточек. */
export function nearbyList(
  partners: readonly NearbyPartner[],
  point: GeoPoint | null,
  query: string,
  limit: number,
): NearbyList {
  const ranked = rankNearby(searchNearby(partners, query), point);
  return { items: ranked.slice(0, Math.max(0, limit)), total: ranked.length };
}
