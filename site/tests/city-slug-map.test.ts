import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CitySlugCollisionError, citySlugIndex, publicCitySlug } from '../src/lib/cities';
import { STATIC_CITIES } from '../src/lib/cities-static';

/**
 * Эталон сопоставления «публичный адрес ↔ CMS-город», собранный при включении
 * городов в CMS: `docs/seo/city-slug-map.csv` (колонки public_slug, cms_id,
 * cms_slug, name, region, population, enabled_before, impressions_14d,
 * clicks_14d, match). Файл живёт в документации, поэтому в его отсутствие
 * проверка пропускается — правило и исключения покрыты `cities.test.ts`.
 */
const MAP_PATH = fileURLToPath(new URL('../../docs/seo/city-slug-map.csv', import.meta.url));

interface MapRow {
  readonly publicSlug: string;
  readonly cmsSlug: string;
  readonly match: string;
}

/** Расхождения правила с CSV, зафиксированные осознанно (см. комментарии в тестах). */
const RULE_DEVIATIONS: readonly string[] = ['blagoveshchensk_bashkortostan'];

function readMapRows(): readonly MapRow[] {
  const lines = readFileSync(MAP_PATH, 'utf8').trim().split(/\r?\n/).slice(1);
  return lines.map((line) => {
    const [publicSlug = '', , cmsSlug = '', , , , , , , match = ''] = line.split(',');
    return { publicSlug, cmsSlug, match };
  });
}

const hasMap = existsSync(MAP_PATH);

describe.skipIf(!hasMap)('сопоставление городов из docs/seo/city-slug-map.csv', () => {
  const rows = hasMap ? readMapRows() : [];

  it('правило даёт тот же публичный slug, что CSV, для всех строк кроме зафиксированных', () => {
    const checked = rows.filter(
      (row) => row.cmsSlug !== '' && !RULE_DEVIATIONS.includes(row.cmsSlug),
    );
    expect(checked.length).toBeGreaterThan(250);

    for (const row of checked) {
      expect(publicCitySlug(row.cmsSlug)).toBe(row.publicSlug);
    }
  });

  it('обратный резолв по CSV однозначен: один публичный адрес — один CMS-город', () => {
    const cmsSlugs = rows
      .filter((row) => row.cmsSlug !== '' && !RULE_DEVIATIONS.includes(row.cmsSlug))
      .map((row) => row.cmsSlug);
    const index = citySlugIndex(cmsSlugs);

    expect(index.size).toBe(new Set(cmsSlugs).size);
    for (const row of rows.filter((item) => item.cmsSlug !== '' && !RULE_DEVIATIONS.includes(item.cmsSlug))) {
      expect(index.get(row.publicSlug)).toBe(row.cmsSlug);
    }
  });

  it('города из CSV без пары в CMS покрыты статическим словарём', () => {
    const missing = rows.filter((row) => row.match === 'missing').map((row) => row.publicSlug);
    const staticRows = rows.filter((row) => row.match === 'static');
    const staticSlugs = STATIC_CITIES.map((city) => city.slug);

    expect(missing).toHaveLength(16);
    expect([...missing].sort()).toEqual(staticSlugs.filter((slug) => missing.includes(slug)).sort());
    for (const slug of missing) expect(staticSlugs).toContain(slug);
    // `static` — адрес, которого нет в CMS вовсе: Щёлкино (Крым) против Щёкино
    // Тульской обл., выключенного в CMS: пара строится статическим словарём.
    expect(staticRows.map((row) => row.publicSlug)).toEqual(['shchyolkino']);
    for (const row of staticRows) {
      expect(row.cmsSlug).toBe('');
      expect(staticSlugs).toContain(row.publicSlug);
    }
  });

  it('Щёлкино — отдельный крымский город, а не алиас Щёкино из CMS', () => {
    // CSV свёл Щёкино (Тульская обл.) и Щёлкино в один адрес `/shchyolkino`;
    // живая страница `/shchyolkino` — Крым, поэтому CMS-slug остаётся своим адресом.
    expect(publicCitySlug('shchyokino')).toBe('shchyokino');
    expect(STATIC_CITIES.find((city) => city.slug === 'shchyolkino')?.region_name).toBe('Республика Крым');
  });

  it('спорные CMS-slug-и получают собственный адрес, а не чужой', () => {
    expect(publicCitySlug('blagoveshchensk_bashkortostan')).toBe('blagoveshchensk-bashkortostan');
    // Железногорск Курской обл. — включённый город и живая страница `/zheleznogorsk`;
    // Красноярский (id 208) выключен, а при включении оба дадут один адрес — citySlugIndex это поймает.
    expect(publicCitySlug('zheleznogorsk_kurskaya')).toBe('zheleznogorsk');
    expect(() => citySlugIndex(['zheleznogorsk', 'zheleznogorsk_kurskaya'])).toThrow(
      CitySlugCollisionError,
    );
  });
});
