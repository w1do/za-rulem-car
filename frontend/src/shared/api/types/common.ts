export type EntityId = number;

export interface PaginationParams {
  page?: number;
  per_page?: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
}

export type MoneyMinor = number;

export type IsoDateTime = string;
