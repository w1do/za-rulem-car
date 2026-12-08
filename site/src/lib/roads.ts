import type { RoadEntry } from './cms/collections';
import { readText } from './cms/values';

/** Префиксы дорог пишутся кириллицей: `m-4` → `М-4`, `a-113` → `А-113`. */
const ROAD_PREFIX_LETTERS: Readonly<Record<string, string>> = {
  m: 'М',
  a: 'А',
  r: 'Р',
};

export function formatRoadCode(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .split('-')
    .map((part, index) => (index === 0 ? (ROAD_PREFIX_LETTERS[part] ?? part.toUpperCase()) : part.toUpperCase()))
    .join('-');
}

/** Код трассы для title и хлебных крошек: `code` записи, иначе slug. */
export function roadCode(road: RoadEntry): string {
  return formatRoadCode(readText(road.values.code) ?? road.slug);
}

/** Название трассы для H1: `name` записи, иначе код. */
export function roadLabel(road: RoadEntry): string {
  return readText(road.values.name) ?? roadCode(road);
}
