import type { ServiceType } from './types';
import { routes } from '../routes';

export const CATALOG_PER_PAGE = 12;
export const DEFAULT_RADIUS_KM = 50;
export const MAX_RADIUS_KM = 500;

export interface CatalogFilters {
  readonly service: ServiceType | null;
  readonly city: string | null;
  readonly radiusKm: number;
  readonly page: number;
}

const SERVICE_TYPES: readonly ServiceType[] = ['fuel_delivery', 'tech_help'];

function parseService(raw: string | null): ServiceType | null {
  return SERVICE_TYPES.find((value) => value === raw) ?? null;
}

function parseRadius(raw: string | null): number {
  if (raw === null) return DEFAULT_RADIUS_KM;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return DEFAULT_RADIUS_KM;
  return Math.min(MAX_RADIUS_KM, Math.max(1, parsed));
}

function parsePage(raw: string | null): number {
  if (raw === null) return 1;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

/** Фильтры каталога из query: неизвестные значения отбрасываются, радиус зажимается. */
export function parseCatalogFilters(params: URLSearchParams): CatalogFilters {
  const city = params.get('city')?.trim() ?? '';
  return {
    service: parseService(params.get('service')),
    city: city === '' || city.length > 128 ? null : city,
    radiusKm: parseRadius(params.get('radius')),
    page: parsePage(params.get('page')),
  };
}

/** Ссылка на каталог с фильтрами: пустые значения и значения по умолчанию не попадают в URL. */
export function catalogHrefFor(base: string, filters: Partial<CatalogFilters>): string {
  const params = new URLSearchParams();
  if (filters.service !== null && filters.service !== undefined) params.set('service', filters.service);
  if (filters.city !== null && filters.city !== undefined && filters.city !== '') params.set('city', filters.city);
  const radius = filters.radiusKm ?? DEFAULT_RADIUS_KM;
  if (radius !== DEFAULT_RADIUS_KM) params.set('radius', String(radius));
  if ((filters.page ?? 1) > 1) params.set('page', String(filters.page ?? 1));
  const query = params.toString();
  return query === '' ? base : `${base}?${query}`;
}

export function catalogHref(filters: Partial<CatalogFilters>): string {
  return catalogHrefFor(routes.drivers(), filters);
}

export function catalogPageCount(total: number, perPage = CATALOG_PER_PAGE): number {
  if (total <= 0) return 0;
  return Math.ceil(total / perPage);
}

/** Пустой результат — не ошибка: API отвечает 200 с пустым списком. */
export function catalogEmptyText(filters: CatalogFilters): string {
  if (filters.city !== null) {
    return `В городе ${filters.city} пока нет исполнителей, которые принимают заявки. Оставьте заявку — подберём экипаж вручную.`;
  }
  return 'Исполнителей с такими фильтрами пока нет. Расширьте радиус или выберите другую услугу.';
}
